import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import './Dashboard.css'

export default function Dashboard() {
	const user = JSON.parse(localStorage.getItem('user') || 'null')
	const navigate = useNavigate()
	const [expanded, setExpanded] = useState(null) // 'create' | 'join' | null

	// Forms
	const [createForm, setCreateForm] = useState({ name: '', language: 'javascript', password: '' })
	const [joinForm, setJoinForm] = useState({ roomId: '', password: '' })

	// UI States
	const [createLoading, setCreateLoading] = useState(false)
	const [joinLoading, setJoinLoading] = useState(false)
	const [createError, setCreateError] = useState('')
	const [joinError, setJoinError] = useState('')
	const [joinInputError, setJoinInputError] = useState('')

	// Handlers
	const handleExpand = (type) => {
		if (expanded === type) return
		setExpanded(type)
		setCreateError('')
		setJoinError('')
	}

	async function handleCreate(e) {
		if (!createForm.name) return
		// If not expanded, this click bubbles to card expand. 
		// If expanded, we want to create. But wait, if we click button while expanded, it bubbles to card... 
		// Card onClick does `handleExpand`. `handleExpand` checks `if (expanded === type) return`. 
		// So bubbling is safe! It won't re-expand/toggle off.
		// However, if we are collapsed, clicking button -> bubbles -> expands. 
		// But we also run the handleCreate logic? 
		// Ideally: 
		// - If collapsed: Click button -> Expand Only. (Don't try to create room with empty data).
		// - If expanded: Click button -> Create Room.

		// Actually, the user says "click anywhere on that card and it should expand".
		// Currently the button is "Create Room".
		// If card is collapsed, form is hidden. Button is visible.
		// If I click button, I expect it to Expand, NOT Create (unless data is prefilled?).
		// But `handleCreate` tries to create. 
		// So I should check `expanded`.

		if (expanded !== 'create') {
			// Let it bubble to expand
			return
		}

		// If expanded, strictly handle creation
		e.stopPropagation() // Stop bubbling so we don't re-trigger expand logic (though harmless)

		if (!createForm.name) return
		setCreateLoading(true)

		setCreateError('')
		try {
			const { data } = await api.post('/rooms', {
				name: createForm.name,
				language: createForm.language,
				password: createForm.password || undefined
			})
			navigate(`/room/${data.roomId}`)
		} catch (err) {
			setCreateError(err?.response?.data?.error || 'Failed to create room')
		} finally { setCreateLoading(false) }
	}

	async function handleJoin(e) {
		if (expanded !== 'join') return // Let bubble to expand

		e.stopPropagation() // Consume click if we are actually submitting

		if (!joinForm.roomId) return
		if (joinForm.roomId.length !== 8) {
			setJoinInputError('Code must be exactly 8 characters')
			return
		}

		setJoinLoading(true)
		setJoinError('')
		setJoinInputError('')
		try {
			await api.post('/rooms/join', joinForm)
			navigate(`/room/${joinForm.roomId}`)
		} catch (err) {
			setJoinError(err?.response?.data?.error || 'Failed to join room')
		} finally { setJoinLoading(false) }
	}

	const handleJoinInputChange = (e) => {
		// Enforce alphabet: 23456789ABCDEFGHJKLMNPQRSTUVWXYZ
		// Regex: [^2-9A-HJKMNP-Z] match anything NOT in alphabet
		const val = e.target.value.toUpperCase().replace(/[^2-9A-HJKMNP-Z]/g, '')
		setJoinForm({ ...joinForm, roomId: val })
		setJoinInputError(val.length > 0 && val.length !== 8 ? 'Code must be exactly 8 characters' : '')
	}

	function handleLogout() {
		if (confirm('Are you sure you want to logout?')) {
			localStorage.removeItem('token')
			localStorage.removeItem('user')
			navigate('/')
		}
	}

	return (
		<div className="dashboard-page">

			{/* --- Minimal Background --- */}
			<div className="bg-curve-container">
				<div className="curve-glow"></div>
				<svg viewBox="0 0 1440 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="bg-curve-svg" preserveAspectRatio="none">
					<path d="M0 600C0 600 233 400 720 400C1207 400 1440 600 1440 600" stroke="url(#gradient-curve)" strokeWidth="2" />
					<defs>
						<linearGradient id="gradient-curve" x1="720" y1="400" x2="720" y2="600" gradientUnits="userSpaceOnUse">
							<stop stopColor="#60A5FA" />
							<stop offset="1" stopColor="#000000" stopOpacity="0" />
						</linearGradient>
					</defs>
				</svg>
			</div>

			{/* --- Navigation --- */}
			<nav className="dashboard-nav">
				<Link to="/" className="brand-logo">
					<span className="text-white">code</span>
					<span className="text-blue-600">collab</span>
					<span className="text-blue-500">.</span>
				</Link>
				<div className="flex items-center gap-6 text-sm font-medium">
					<Link to="/dashboard" className="text-white cursor-pointer hover:text-blue-400 transition-colors">Dashboard</Link>
					<button
						onClick={handleLogout}
						className="text-zinc-400 hover:text-red-500 transition-colors duration-300"
					>
						Logout
					</button>
				</div>
			</nav>

			{/* --- Main Content --- */}
			<main className="dashboard-main">

				{/* Headline */}
				<h1 className="dashboard-headline">
					<span className="headline-gradient">
						Ready to collaborate?
					</span>
				</h1>

				{/* Cards Container */}
				<div className="cards-grid">

					{/* --- CREATE ROOM CARD --- */}
					<div
						onClick={() => handleExpand('create')}
						className={`
							glass-card card-create group
							${expanded === 'create' ? 'expanded' : ''}
							${expanded === 'join' ? 'card-dimmed' : ''}
						`}
					>
						{/* Icon */}
						<div className="card-icon icon-blue">
							<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
								<path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
							</svg>
						</div>

						{/* Text */}
						<h2 className="text-2xl font-bold text-white mb-2">Create Room</h2>
						<p className="text-zinc-400 mb-8 min-h-[48px]">Spin up a new high-performance session for your team.</p>

						{/* Expanded Form */}
						<div
							onClick={e => e.stopPropagation()}
							className={`form-expand-container ${expanded === 'create' ? 'open' : ''}`}
						>
							<div className="space-y-4">
								<input
									className="input-glass"
									placeholder="Room Name (e.g. Daily Standup)"
									value={createForm.name}
									onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
								/>

								<div className="grid grid-cols-2 gap-4">
									<select
										className="input-glass appearance-none"
										value={createForm.language}
										onChange={e => setCreateForm({ ...createForm, language: e.target.value })}
									>
										<option value="javascript" className="bg-zinc-900">JavaScript</option>
										<option value="python" className="bg-zinc-900">Python</option>
										<option value="java" className="bg-zinc-900">Java</option>
										<option value="cpp" className="bg-zinc-900">C++</option>
										<option value="go" className="bg-zinc-900">Go</option>
									</select>
									<input
										type="password"
										className="input-glass"
										placeholder="Password (opt)"
										value={createForm.password}
										onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
									/>
								</div>
							</div>
							{createError && <p className="text-red-400 text-sm mt-2">{createError}</p>}
						</div>

						{/* Button */}
						<button
							onClick={handleCreate}
							disabled={createLoading}
							className="btn-glass btn-create disabled:opacity-70"
						>
							{createLoading ? 'Creating...' : 'Create Room'}
						</button>
					</div>

					{/* --- JOIN ROOM CARD --- */}
					<div
						onClick={() => handleExpand('join')}
						className={`
							glass-card card-join group
							${expanded === 'join' ? 'expanded' : ''}
							${expanded === 'create' ? 'card-dimmed' : ''}
						`}
					>
						{/* Icon */}
						<div className="card-icon icon-purple">
							<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
								<path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
							</svg>
						</div>

						{/* Text */}
						<h2 className="text-2xl font-bold text-white mb-2">Join Room</h2>
						<p className="text-zinc-400 mb-8 min-h-[48px]">Enter an existing room code to jump in.</p>

						{/* Input Field */}
						<div
							onClick={e => e.stopPropagation()}
							className={`form-expand-container ${expanded === 'join' ? 'open' : ''}`}
						>
							<div className="relative mb-4">
								<input
									className="input-glass font-mono tracking-wider uppercase"
									placeholder="Room ID (8 chars)"
									maxLength={8}
									value={joinForm.roomId}
									onChange={handleJoinInputChange}
								/>
								<button
									onClick={async () => {
										try {
											const t = await navigator.clipboard.readText();
											// Apply same filter to pasted text
											const val = t.toUpperCase().replace(/[^2-9A-HJKMNP-Z]/g, '').slice(0, 8);
											setJoinForm(p => ({ ...p, roomId: val }))
											setJoinInputError(val.length !== 8 ? 'Code must be exactly 8 characters' : '')
										} catch (e) { }
									}}
									className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
								>
									<i className="fa-regular fa-clipboard"></i>
								</button>
							</div>
							<input
								type="password"
								className="input-glass"
								placeholder="Password (if required)"
								value={joinForm.password}
								onChange={e => setJoinForm({ ...joinForm, password: e.target.value })}
							/>
							{joinInputError && <p className="text-yellow-400 text-sm mt-2"><i className="fa-solid fa-circle-exclamation mr-1"></i> {joinInputError}</p>}
							{joinError && <p className="text-red-400 text-sm mt-2">{joinError}</p>}
						</div>

						{/* Button */}
						<button
							onClick={handleJoin}
							disabled={joinLoading}
							className="btn-glass btn-join disabled:opacity-70"
						>
							{joinLoading ? 'Joining...' : 'Join Room'}
						</button>
					</div>

				</div>
			</main>

			{/* --- Footer --- */}
			<footer className="dashboard-footer">
				<div>© 2025 CodeCollab Inc.</div>
				<div className="flex gap-6">
					<a href="#" className="hover:text-white transition-colors">About</a>
					<a href="#" className="hover:text-white transition-colors">Docs</a>
					<a href="https://github.com/" target="_blank" rel="noreferrer">GitHub</a>
					<a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
				</div>
			</footer>
		</div>
	)
}
