import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function Login() {
	const navigate = useNavigate()
	const [form, setForm] = useState({ email: '', password: '' })
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(false)

	async function onSubmit(e) {
		e.preventDefault()
		setError('')
		setLoading(true)
		try {
			const { data } = await api.post('/auth/login', form)
			localStorage.setItem('token', data.token)
			localStorage.setItem('user', JSON.stringify(data.user))
			navigate('/dashboard')
		} catch (e) {
			setError(e?.response?.data?.error || 'Login failed')
		} finally { setLoading(false) }
	}

	return (
		<div className="max-w-md mx-auto px-4 py-12">
			<h2 className="text-2xl font-semibold mb-6">Login</h2>
			<form className="grid gap-3" onSubmit={onSubmit}>
				<input className="border rounded px-3 py-2" placeholder="Email" type="email" value={form.email} onChange={e=>setForm({ ...form, email: e.target.value })} required />
				<input className="border rounded px-3 py-2" placeholder="Password" type="password" value={form.password} onChange={e=>setForm({ ...form, password: e.target.value })} required />
				{error && <p className="text-red-600 text-sm">{error}</p>}
				<button className="btn btn-primary" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
			</form>
			<div className="mt-4 text-sm flex justify-between">
				<span></span>
				<Link to="#" className="opacity-70">Forgot Password?</Link>
			</div>
			<p className="mt-4 text-sm">No account? <Link to="/signup" className="text-blue-600">Create one</Link></p>
		</div>
	)
}



