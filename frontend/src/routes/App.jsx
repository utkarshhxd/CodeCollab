import React from 'react'
import { Routes, Route, Link, Navigate, useNavigate, Outlet } from 'react-router-dom'
import Landing from './Landing.jsx'
import Auth from './Auth.jsx'
import Dashboard from './Dashboard.jsx'
import CreateRoom from './CreateRoom.jsx'
import JoinRoom from './JoinRoom.jsx'
import RoomEditor from './RoomEditor.jsx'

function useAuth() {
	const token = localStorage.getItem('token')
	const user = token ? JSON.parse(localStorage.getItem('user') || 'null') : null
	return { token, user }
}

function ProtectedRoute({ children }) {
	const { token } = useAuth()
	return token ? children : <Navigate to="/login" replace />
}

// Layout wrapper for pages that need the standard Header/Footer
function DefaultLayout() {
	const navigate = useNavigate()
	const { user } = useAuth()

	return (
		<div className="min-h-dvh flex flex-col">
			<header className="border-b border-gray-200 dark:border-gray-800">
				<div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
					<Link to="/" className="font-semibold text-xl">code<span className="text-blue-600">collab</span><span className="text-blue-500">.</span></Link>
					<nav className="flex items-center gap-3">
						{user ? (
							<>
								<Link to="/dashboard" className="btn btn-outline">Dashboard</Link>
								<button className="btn btn-outline" onClick={() => { localStorage.clear(); navigate('/'); }}>Logout</button>
							</>
						) : (
							<>
								<Link to="/room/demo" className="btn btn-primary">Login/Sign Up</Link>
							</>
						)}
					</nav>
				</div>
			</header>
			<main className="flex-1">
				<Outlet />
			</main>
			<footer className="border-t border-gray-200 dark:border-gray-800">
				<div className="max-w-7xl mx-auto px-4 py-6 text-sm flex flex-wrap gap-4 items-center justify-between">
					<p>© {new Date().getFullYear()} CodeCollab</p>
					<nav className="flex gap-4 opacity-80">
						<a href="#about">About</a>
						<a href="#docs">Docs</a>
						<a href="https://github.com/" target="_blank" rel="noreferrer">GitHub</a>
						<a href="#privacy">Privacy Policy</a>
					</nav>
				</div>
			</footer>
		</div>
	)
}

export default function App() {
	return (
		<Routes>
			{/* Public / Default Layout Routes */}
			<Route element={<DefaultLayout />}>
				<Route index element={<Landing />} />
				<Route path="/login" element={<Auth initialMode="login" />} />
				<Route path="/signup" element={<Auth initialMode="signup" />} />
				{/* Basic create/join pages if accessed directly, though they might be redundant now */}
				<Route path="/create" element={<ProtectedRoute><CreateRoom /></ProtectedRoute>} />
				<Route path="/join" element={<ProtectedRoute><JoinRoom /></ProtectedRoute>} />
			</Route>

			{/* Fullscreen Routes (No Default Header/Footer) */}
			<Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
			<Route path="/room/:roomId" element={<ProtectedRoute><RoomEditor /></ProtectedRoute>} />
		</Routes>
	)
}
