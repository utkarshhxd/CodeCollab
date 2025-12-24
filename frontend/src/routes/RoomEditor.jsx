import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CodeMirror from '@uiw/react-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { io } from 'socket.io-client'
import { BACKEND_URL, api } from '../lib/api'
import './RoomEditor.css'

const languageExtensions = {
	javascript,
	python,
	cpp,
	java
}

export default function RoomEditor() {
	const { roomId } = useParams()
	const navigate = useNavigate()
	const user = JSON.parse(localStorage.getItem('user') || 'null')
	const token = localStorage.getItem('token')

	// Core State
	const [doc, setDoc] = useState('')
	const [chat, setChat] = useState([])
	const [users, setUsers] = useState([])
	const [language, setLanguage] = useState('javascript')
	const [output, setOutput] = useState('')
	const [stdin, setStdin] = useState('')
	const [running, setRunning] = useState(false)
	const [showToast, setShowToast] = useState(false)

	// UI State
	const [input, setInput] = useState('')
	// activeTab removed
	const [consoleTab, setConsoleTab] = useState('output') // 'output' | 'input'
	const [isChatOpen, setIsChatOpen] = useState(true)

	// Chat Smart Scroll State
	const [showNewMsg, setShowNewMsg] = useState(false)
	const chatContainerRef = useRef(null)
	const isAtBottomRef = useRef(true) // Track if user is at bottom
	const socketRef = useRef(null)

	// --- Chat Scroll Logic ---
	const handleChatScroll = () => {
		if (!chatContainerRef.current) return
		const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current
		// Tolerance of 50px
		const atBottom = scrollHeight - scrollTop - clientHeight <= 100
		isAtBottomRef.current = atBottom

		if (atBottom) {
			setShowNewMsg(false)
		}
	}

	const scrollToBottom = (smooth = true) => {
		if (chatContainerRef.current) {
			chatContainerRef.current.scrollTo({
				top: chatContainerRef.current.scrollHeight,
				behavior: smooth ? 'smooth' : 'auto'
			})
			setShowNewMsg(false)
			isAtBottomRef.current = true
		}
	}

	// Helper to scroll only if already at bottom
	useEffect(() => {
		if (isAtBottomRef.current) {
			scrollToBottom(true)
		} else {
			// If we are not at bottom, and the message is NOT from us, show badge
			const lastMsg = chat[chat.length - 1]
			if (lastMsg && lastMsg.user.username !== user?.username) {
				setShowNewMsg(true)
			}
		}
	}, [chat, user?.username])
	// -------------------------

	const ext = useMemo(() => [
		languageExtensions[language] ? languageExtensions[language]() : javascript(),
	], [language])

	// Socket & Init
	useEffect(() => {
		const s = io(BACKEND_URL, { transports: ['websocket'] })
		socketRef.current = s
		s.emit('authenticate', token)
		s.on('authenticated', () => { s.emit('join-room', { roomId }) })
		s.on('doc-init', ({ doc, language }) => { setDoc(doc); if (language) setLanguage(language) })
		s.on('doc-change', ({ doc }) => setDoc(doc))
		s.on('chat-message', (msg) => setChat((c) => [...c, msg]))
		s.on('chat-history', (history) => setChat(history))
		s.on('user-list', (list) => setUsers(list))

		return () => { s.disconnect() }
	}, [roomId, token])

	function onChange(value) {
		setDoc(value)
		socketRef.current?.emit('doc-change', { roomId, doc: value })
	}

	function sendMessage(e) {
		e.preventDefault()
		if (!input.trim()) return
		socketRef.current?.emit('chat-message', { roomId, text: input.trim(), timestamp: Date.now() })
		setInput('')
		// When WE send a message, force scroll to bottom
		setTimeout(() => scrollToBottom(true), 50)
		isAtBottomRef.current = true
	}

	async function runCode() {
		setRunning(true);
		setConsoleTab('output');
		setOutput('');
		try {
			const files = [{ name: `main.${language === 'python' ? 'py' : language === 'javascript' ? 'js' : language === 'cpp' ? 'cpp' : 'java'}`, content: doc }]
			const { data } = await api.post('/execute', {
				language: language === 'cpp' ? 'c++' : language,
				files,
				stdin: stdin
			})
			setOutput((data.run && (data.run.output || data.run.stderr)) || JSON.stringify(data))
		} catch (e) {
			setOutput(e?.response?.data?.detail || 'Execution error')
		} finally { setRunning(false) }
	}

	function leaveRoom() {
		if (confirm('Leave this session?')) navigate('/dashboard')
	}

	function copyRoomId() {
		navigator.clipboard.writeText(roomId)
		setShowToast(true)
		setTimeout(() => setShowToast(false), 2000)
	}

	const displayRoomId = (roomId || '').slice(0, 8).toUpperCase()

	return (
		<div className="editor-page">
			{/* Toast */}
			{showToast && (
				<div className="toast-notification">
					<i className="fa-solid fa-check-circle text-green-400"></i>
					<span>Room code copied</span>
				</div>
			)}

			{/* 1. Top App Bar */}
			<header className="editor-header">
				{/* Left: Product & Room */}
				<div className="header-left">
					<div className="brand-text mr-6">
						codecollab.<span className="brand-suffix">live</span>
					</div>

					<div
						className="room-badge"
						onClick={copyRoomId}
						title="Click to copy room code"
					>
						<span className="text-gray-400">Room</span>
						<span className="room-code">{displayRoomId}</span>
						<i className="fa-regular fa-copy opacity-50 text-xs"></i>
					</div>

					<div className="vertical-divider"></div>

					<div className="brand-live-badge">
						<span className="live-dot"></span>
						Live
					</div>
				</div>

				{/* Center: Language & Actions */}
				<div className="header-center">
					<select
						className="lang-select"
						value={language}
						onChange={(e) => setLanguage(e.target.value)}
					>
						<option value="javascript">JavaScript</option>
						<option value="python">Python</option>
						<option value="java">Java</option>
						<option value="cpp">C++</option>
						<option value="go">Go</option>
					</select>
					<button onClick={runCode} disabled={running} className="btn-run">
						{running ? <i className="fa-solid fa-circle-notch fa-spin"></i> : <i className="fa-solid fa-play text-xs"></i>}
						Run
					</button>
				</div>

				{/* Right: Actions */}
				<div className="header-right">
					<button onClick={leaveRoom} className="btn-leave-header group" title="Leave Session">
						<span className="mr-2 text-sm font-medium group-hover:text-red-500 transition-colors">Leave Session</span>
						<i className="fa-solid fa-arrow-right-from-bracket group-hover:text-red-500 transition-colors"></i>
					</button>

					<div className="user-avatar-sm">
						{user?.username?.slice(0, 2).toUpperCase() || 'ME'}
					</div>
				</div>
			</header>

			{/* 2. Main Workspace */}
			<div className="editor-layout">

				{/* Left Sidebar */}
				<aside className="editor-sidebar hidden md:flex">
					<div className="sidebar-content flex flex-col h-full">
						<div className="flex-1 overflow-y-auto">
							<div className="space-y-2">
								{users.map(u => (
									<div key={u} className="flex items-center gap-2 p-2 rounded-md hover:bg-white/5 transition-colors">
										<div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]"></div>
										<span className="text-sm text-gray-300">{u === user?.id ? 'You' : u}</span>
									</div>
								))}
							</div>
						</div>


					</div>
				</aside>

				{/* Center: Editor & Output */}
				<main className="editor-main">
					{/* Editor */}
					<div className="code-container">
						<CodeMirror
							value={doc}
							height="100%"
							theme="dark"
							extensions={ext}
							onChange={onChange}
							className="h-full text-base"
							basicSetup={{
								lineNumbers: true,
								highlightActiveLine: true,
								highlightActiveLineGutter: true,
							}}
						/>
					</div>

					{/* Output / Input Console */}
					<div className="editor-console">
						<div className="console-header">
							<div className="flex gap-4 h-full">
								<button
									className={`tab-console ${consoleTab === 'output' ? 'active' : ''}`}
									onClick={() => setConsoleTab('output')}
								>
									Output
								</button>
								<button
									className={`tab-console ${consoleTab === 'input' ? 'active' : ''}`}
									onClick={() => setConsoleTab('input')}
								>
									Input
								</button>
							</div>

							{consoleTab === 'output' && output && (
								<button onClick={() => setOutput('')} className="ml-auto text-xs text-gray-500 hover:text-white transition-colors">
									<i className="fa-solid fa-trash-can mr-1"></i> Clear
								</button>
							)}
						</div>

						<div className="console-body">
							{consoleTab === 'output' ? (
								<div className="console-output">
									{output ? output : <span className="opacity-30 italic">Run code to see output...</span>}
								</div>
							) : (
								<textarea
									className="console-input"
									value={stdin}
									onChange={(e) => setStdin(e.target.value)}
									placeholder="Enter input here (stdin)..."
									spellCheck="false"
								/>
							)}
						</div>
					</div>
				</main>

				{/* Right: Chat (Completely Rebuilt) */}
				<aside
					className={`editor-right hidden md:flex ${isChatOpen ? 'w-[320px]' : 'w-[40px]'} transition-all duration-300`}
				>
					<div className="chat-header">
						{isChatOpen && <span className="info-label mb-0">Chat</span>}
						<button
							onClick={() => setIsChatOpen(!isChatOpen)}
							className="ml-auto text-gray-500 hover:text-white"
						>
							<i className={`fa-solid ${isChatOpen ? 'fa-chevron-right' : 'fa-message'}`}></i>
						</button>
					</div>

					{isChatOpen && (
						<div className="chat-content flex flex-col h-full overflow-hidden relative">

							{/* New Messages Indicator (Fixed above input or bottom of list) */}
							{showNewMsg && (
								<button
									onClick={() => scrollToBottom(true)}
									className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-full shadow-xl text-xs font-bold animate-bounce z-20 flex items-center gap-2 transition-colors"
								>
									<i className="fa-solid fa-arrow-down"></i> New messages
								</button>
							)}

							<div
								className="chat-messages"
								ref={chatContainerRef}
								onScroll={handleChatScroll}
							>
								{chat.length === 0 ? (
									<div className="empty-chat">
										<i className="fa-regular fa-comments empty-chat-icon"></i>
										<span className="empty-chat-text">Start the conversation...</span>
									</div>
								) : (
									chat.map((m, i) => {
										const isMe = m.user.username === user?.username;
										const prev = chat[i - 1];
										const next = chat[i + 1];

										// Grouping logic: New group if different user or > 2 mins gap
										const isNewGroup = !prev || prev.user.username !== m.user.username || (m.timestamp - prev.timestamp > 2 * 60 * 1000);
										const isLastInGroup = !next || next.user.username !== m.user.username || (next.timestamp - m.timestamp > 2 * 60 * 1000);

										const date = new Date(m.timestamp);
										const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

										return (
											<div key={i} className={`chat-row ${isMe ? 'chat-row-me' : 'chat-row-other'} ${isNewGroup ? 'group-start' : ''} ${isLastInGroup ? 'group-end' : ''}`}>
												{/* Header only for new groups */}
												{isNewGroup && (
													<div className={`chat-msg-header ${isMe ? 'text-right' : 'text-left'}`}>
														<span className="msg-user">{m.user.username}</span>
														<span className="msg-time">{timeStr}</span>
													</div>
												)}

												{/* Message Bubble */}
												<div className="msg-bubble-container">
													<div className="msg-bubble">
														{m.text}
													</div>
												</div>
											</div>
										)
									})
								)}
							</div>

							<form onSubmit={sendMessage} className="chat-input-area">
								<div className="input-wrapper">
									<input
										className="chat-input"
										placeholder="Message..."
										value={input}
										onChange={e => setInput(e.target.value)}
									/>
								</div>
								<button type="submit" className="btn-chat-send" disabled={!input.trim()}>
									<i className="fa-solid fa-paper-plane"></i>
								</button>
							</form>
						</div>
					)}
				</aside>
			</div>
		</div>
	)
}
