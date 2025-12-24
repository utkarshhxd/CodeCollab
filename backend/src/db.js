import mongoose from 'mongoose'

export async function connectMongo(uri) {
	if (!uri) throw new Error('MONGODB_URI is required')
	mongoose.set('strictQuery', true)
	await mongoose.connect(uri)
	return mongoose
}

const userSchema = new mongoose.Schema({
	username: { type: String, required: true },
	email: { type: String, required: true, unique: true },
	passwordHash: { type: String, required: true },
	avatar: String
}, { timestamps: true })

const roomSchema = new mongoose.Schema({
	name: { type: String, required: true },
	roomId: { type: String, unique: true, required: true, index: true },
	language: { type: String, default: 'javascript' },
	ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
	passwordHash: String,
	doc: { type: String, default: '' },
	members: [{ type: String }]
}, { timestamps: true })

const chatSchema = new mongoose.Schema({
	roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', index: true },
	user: { id: String, username: String },
	text: String,
	timestamp: Number
})

export const User = mongoose.model('User', userSchema)
export const Room = mongoose.model('Room', roomSchema)
export const Chat = mongoose.model('Chat', chatSchema)



