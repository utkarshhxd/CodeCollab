import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function JoinRoom() {
	const [form, setForm] = useState({ roomId: '', password: '' })
	const [error, setError] = useState('')
	const navigate = useNavigate()

	async function onSubmit(e) {
		e.preventDefault()
		setError('')
		try {
			await api.post('/rooms/join', form)
			navigate(`/room/${form.roomId}`)
		} catch (e) {
			setError(e?.response?.data?.error || 'Failed to join room')
		}
	}

	return (
		<div className="max-w-lg mx-auto px-4 py-8">
			<h2 className="text-2xl font-semibold mb-4">Join Room</h2>
			<form className="grid gap-3" onSubmit={onSubmit}>
				<input className="border rounded px-3 py-2" placeholder="Room ID" value={form.roomId} onChange={e=>setForm({ ...form, roomId: e.target.value })} required />
				<input className="border rounded px-3 py-2" placeholder="Password (if required)" value={form.password} onChange={e=>setForm({ ...form, password: e.target.value })} />
				{error && <p className="text-red-600 text-sm">{error}</p>}
				<button className="btn btn-primary">Join Room</button>
			</form>
		</div>
	)
}



