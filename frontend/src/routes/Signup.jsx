import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function Signup() {
	const navigate = useNavigate()
	const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' })
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(false)

	async function onSubmit(e) {
		e.preventDefault()
		setError('')
		if (form.password !== form.confirm) { setError('Passwords do not match'); return }
		setLoading(true)
		try {
			await api.post('/auth/signup', { username: form.username, email: form.email, password: form.password })
			navigate('/login')
		} catch (e) {
			setError(e?.response?.data?.error || 'Signup failed')
		} finally { setLoading(false) }
	}

	return (
		<div className="max-w-md mx-auto px-4 py-12">
			<h2 className="text-2xl font-semibold mb-6">Create Account</h2>
			<form className="grid gap-3" onSubmit={onSubmit}>
				<input className="border rounded px-3 py-2" placeholder="Username" value={form.username} onChange={e=>setForm({ ...form, username: e.target.value })} required />
				<input className="border rounded px-3 py-2" placeholder="Email" type="email" value={form.email} onChange={e=>setForm({ ...form, email: e.target.value })} required />
				<input className="border rounded px-3 py-2" placeholder="Password" type="password" value={form.password} onChange={e=>setForm({ ...form, password: e.target.value })} required />
				<input className="border rounded px-3 py-2" placeholder="Confirm Password" type="password" value={form.confirm} onChange={e=>setForm({ ...form, confirm: e.target.value })} required />
				{error && <p className="text-red-600 text-sm">{error}</p>}
				<button className="btn btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Account'}</button>
			</form>
			<p className="mt-4 text-sm">Already have an account? <Link to="/login" className="text-blue-600">Login</Link></p>
		</div>
	)
}



