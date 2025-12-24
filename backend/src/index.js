import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Server as SocketIOServer } from 'socket.io';
import { nanoid } from 'nanoid';
import axios from 'axios';
import { connectMongo, User, Room, Chat } from './db.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
	cors: { origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'], credentials: true }
});

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'] }));
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/codecollab';
await connectMongo(MONGODB_URI);

function authMiddleware(req, res, next) {
	const authHeader = req.headers.authorization || '';
	const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
	if (!token) return res.status(401).json({ error: 'Missing token' });
	try {
		const payload = jwt.verify(token, JWT_SECRET);
		req.user = payload;
		next();
	} catch (e) {
		return res.status(401).json({ error: 'Invalid token' });
	}
}

// Auth routes
app.post('/api/auth/signup', async (req, res) => {
	const { username, email, password } = req.body || {};
	if (!username || !email || !password) return res.status(400).json({ error: 'Missing fields' });
	const exists = await User.findOne({ email }).lean();
	if (exists) return res.status(409).json({ error: 'Email already registered' });
	const passwordHash = await bcrypt.hash(password, 10);
	const avatar = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(username)}`;
	await User.create({ username, email, passwordHash, avatar });
	return res.json({ success: true });
});

app.post('/api/auth/login', async (req, res) => {
	const { email, password } = req.body || {};
	const user = await User.findOne({ email });
	if (!user) return res.status(401).json({ error: 'Invalid credentials' });
	const ok = await bcrypt.compare(password, user.passwordHash);
	if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
	const token = jwt.sign({ id: String(user._id), username: user.username, email: user.email, avatar: user.avatar }, JWT_SECRET, { expiresIn: '7d' });
	return res.json({ token, user: { id: String(user._id), username: user.username, email: user.email, avatar: user.avatar } });
});

// Rooms
app.post('/api/rooms', authMiddleware, async (req, res) => {
	const { name, language, password } = req.body || {};
	if (!name || !language) return res.status(400).json({ error: 'Missing fields' });

	// Generate 8-char alphanumeric room code (custom alphabet, collision-safe)
	const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
	let roomDoc;
	let attempts = 0;
	const MAX_ATTEMPTS = 5;

	while (attempts < MAX_ATTEMPTS) {
		let roomId = '';
		for (let i = 0; i < 8; i++) {
			roomId += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
		}

		try {
			roomDoc = await Room.create({
				name,
				language,
				ownerId: req.user.id,
				passwordHash: password ? await bcrypt.hash(password, 10) : undefined,
				members: [],
				roomId
			});
			break; // Success
		} catch (e) {
			if (e.code === 11000) {
				// Duplicate key error, retry
				attempts++;
				continue;
			}
			throw e; // Other error
		}
	}

	if (!roomDoc) {
		return res.status(500).json({ error: 'Failed to generate unique room code. Please try again.' });
	}

	return res.json({ roomId: roomDoc.roomId });
});

app.post('/api/rooms/join', authMiddleware, async (req, res) => {
	const { roomId, password } = req.body || {};
	// roomId here is the 8-char string
	const room = await Room.findOne({ roomId });
	if (!room) return res.status(404).json({ error: 'Room not found' });
	if (room.passwordHash) {
		const ok = await bcrypt.compare(password || '', room.passwordHash);
		if (!ok) return res.status(403).json({ error: 'Invalid room password' });
	}
	// Return the 8-char roomId in the response object as 'id' or keep 'id' as internal _id?
	// Frontend expects `room.id` to be the ID it acts upon? 
	// Wait, existing code `return res.json({ ok: true, room: { id: String(room._id), ... } });`
	// If I change this to return 8-char ID as `id`, it might break things if frontend expects ObjectId.
	// But frontend uses this ID for `navigate` and display. 
	// Dashboard.jsx join sends user to `navigate('/room/' + roomId)`.
	// So `join` endpoint just validates.
	// But `RoomEditor` might use `room.id`.
	// Let's look at `Dashboard.jsx`: `navigate('/room/' + joinForm.roomId)`. It uses the INPUT string.
	// So the join response `room` object is less critical for navigation, but might be used for state.
	// Safest: Return `id: room.roomId` (the 8-char one) so frontend consistently sees the 8-char ID.
	return res.json({ ok: true, room: { id: room.roomId, name: room.name, language: room.language } });
});

// Piston proxy (optional)
app.post('/api/execute', authMiddleware, async (req, res) => {
	try {
		const { language, version = '*', files } = req.body || {};
		const resp = await axios.post('https://emkc.org/api/v2/piston/execute', { language, version, files });
		return res.json(resp.data);
	} catch (e) {
		return res.status(500).json({ error: 'Execution failed', detail: e?.response?.data || e.message });
	}
});

// Socket.io realtime
io.on('connection', (socket) => {
	let currentRoomId = null; // This will store the 8-char string
	let user = null;

	socket.on('authenticate', (token) => {
		try {
			user = jwt.verify(token, JWT_SECRET);
			socket.emit('authenticated', { user });
		} catch {
			socket.emit('unauthorized');
		}
	});

	socket.on('join-room', async ({ roomId }) => {
		// roomId is 8-char string
		if (!user) return;
		const room = await Room.findOne({ roomId });
		if (!room) return;

		if (currentRoomId) socket.leave(currentRoomId);
		currentRoomId = roomId;
		socket.join(roomId);

		const members = new Set(room.members || []);
		members.add(user.id);
		room.members = Array.from(members);
		await room.save();

		io.to(roomId).emit('user-list', room.members);
		// Sync doc and recent chat to the new user
		socket.emit('doc-init', { doc: room.doc || '', language: room.language });

		// Chat history still linked via _id
		const history = await Chat.find({ roomId: room._id }).sort({ timestamp: 1 }).limit(50).lean();
		socket.emit('chat-history', history);
	});

	socket.on('doc-change', async ({ roomId, doc }) => {
		const room = await Room.findOne({ roomId });
		if (!room) return;
		room.doc = doc;
		await room.save();
		socket.to(roomId).emit('doc-change', { doc });
	});

	socket.on('chat-message', async ({ roomId, text, timestamp }) => {
		if (!user) return;
		const room = await Room.findOne({ roomId });
		if (!room) return;

		const msg = { id: nanoid(10), user: { id: user.id, username: user.username }, text, timestamp };
		// Link chat to internal _id
		await Chat.create({ roomId: room._id, user: msg.user, text, timestamp });
		io.to(roomId).emit('chat-message', msg);
	});

	socket.on('disconnect', async () => {
		if (currentRoomId && user) {
			const room = await Room.findOne({ roomId: currentRoomId });
			if (room) {
				room.members = (room.members || []).filter((m) => m !== user.id);
				await room.save();
				io.to(currentRoomId).emit('user-list', room.members);
			}
		}
	});
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT || 4000);
server.listen(PORT, () => {
	console.log(`CodeCollab backend running on http://localhost:${PORT}`);
});


