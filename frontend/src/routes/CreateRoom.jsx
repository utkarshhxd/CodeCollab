import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function CreateRoom() {
	const [form, setForm] = useState({ name: '', language: 'javascript', password: '' })
	const [error, setError] = useState('')
	const navigate = useNavigate()

	async function onSubmit(e) {
		e.preventDefault()
		setError('')
		try {
			const { data } = await api.post('/rooms', { name: form.name, language: form.language, password: form.password || undefined })
			navigate(`/room/${data.roomId}`)
		} catch (e) {
			setError(e?.response?.data?.error || 'Failed to create room')
		}
	}

	return (
		<div className="max-w-lg mx-auto px-4 py-8">
			<h2 className="text-2xl font-semibold mb-4">Create Room</h2>
			<form className="grid gap-3" onSubmit={onSubmit}>
				<input className="border rounded px-3 py-2" placeholder="Room Name" value={form.name} onChange={e=>setForm({ ...form, name: e.target.value })} required />
				<select className="border rounded px-3 py-2" value={form.language} onChange={e=>setForm({ ...form, language: e.target.value })}>
					<option value="javascript">JavaScript</option>
					<option value="python">Python</option>
					<option value="cpp">C++</option>
					<option value="java">Java</option>
				</select>
				<input className="border rounded px-3 py-2" placeholder="Password (optional)" value={form.password} onChange={e=>setForm({ ...form, password: e.target.value })} />
				{error && <p className="text-red-600 text-sm">{error}</p>}
				<button className="btn btn-primary">Create Room</button>
			</form>
		</div>
	)
}



