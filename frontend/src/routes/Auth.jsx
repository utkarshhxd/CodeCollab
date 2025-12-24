import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import './Auth.css'

export default function Auth({ initialMode = 'login' }) {
    const navigate = useNavigate()
    const [isSignUp, setIsSignUp] = useState(initialMode === 'signup')

    // Login State
    const [loginForm, setLoginForm] = useState({ email: '', password: '' })
    const [loginError, setLoginError] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)

    // Signup State
    const [signupForm, setSignupForm] = useState({ username: '', email: '', password: '' })
    const [signupError, setSignupError] = useState('')
    const [signupLoading, setSignupLoading] = useState(false)

    useEffect(() => {
        setIsSignUp(initialMode === 'signup')
    }, [initialMode])

    async function handleLogin(e) {
        e.preventDefault()
        setLoginError('')
        setLoginLoading(true)
        try {
            const { data } = await api.post('/auth/login', loginForm)
            localStorage.setItem('token', data.token)
            localStorage.setItem('user', JSON.stringify(data.user))
            navigate('/dashboard')
        } catch (e) {
            setLoginError(e?.response?.data?.error || 'Login failed')
        } finally { setLoginLoading(false) }
    }

    async function handleSignup(e) {
        e.preventDefault()
        setSignupError('')
        setSignupLoading(true)
        try {
            await api.post('/auth/signup', signupForm)
            // Auto switch to login or auto-login could happen here. 
            // For now, let's switch to login view and prefill email.
            setIsSignUp(false)
            setLoginForm(prev => ({ ...prev, email: signupForm.email }))
            setLoginError('Account created! Please sign in.')
        } catch (e) {
            setSignupError(e?.response?.data?.error || 'Signup failed')
        } finally { setSignupLoading(false) }
    }

    return (
        <div className="auth-wrapper">
            <div className={`auth-container ${isSignUp ? 'right-panel-active' : ''}`} id="container">

                {/* Sign Up Container */}
                <div className="form-container sign-up-container">
                    <form onSubmit={handleSignup}>
                        <h1>Create Account</h1>
                        <div className="social-container">
                            <a href="#" className="social"><i className="fab fa-facebook-f"></i></a>
                            <a href="#" className="social"><i className="fab fa-google-plus-g"></i></a>
                            <a href="#" className="social"><i className="fab fa-linkedin-in"></i></a>
                        </div>
                        <span>or use your email for registration</span>
                        <input type="text" placeholder="Username" value={signupForm.username} onChange={e => setSignupForm({ ...signupForm, username: e.target.value })} required />
                        <input type="email" placeholder="Email" value={signupForm.email} onChange={e => setSignupForm({ ...signupForm, email: e.target.value })} required />
                        <input type="password" placeholder="Password" value={signupForm.password} onChange={e => setSignupForm({ ...signupForm, password: e.target.value })} required />
                        {signupError && <p style={{ color: 'red', margin: '5px 0' }}>{signupError}</p>}
                        <button disabled={signupLoading}>{signupLoading ? 'Creating...' : 'Sign Up'}</button>
                    </form>
                </div>

                {/* Sign In Container */}
                <div className="form-container sign-in-container">
                    <form onSubmit={handleLogin}>
                        <h1>Sign in</h1>
                        <div className="social-container">
                            <a href="#" className="social"><i className="fab fa-facebook-f"></i></a>
                            <a href="#" className="social"><i className="fab fa-google-plus-g"></i></a>
                            <a href="#" className="social"><i className="fab fa-linkedin-in"></i></a>
                        </div>
                        <span>or use your account</span>
                        <input type="email" placeholder="Email" value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} required />
                        <input type="password" placeholder="Password" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} required />
                        {loginError && <p style={{ color: loginError.includes('created') ? 'green' : 'red', margin: '5px 0', fontSize: '12px' }}>{loginError}</p>}
                        <a href="#">Forgot your password?</a>
                        <button disabled={loginLoading}>{loginLoading ? 'Signing In...' : 'Sign In'}</button>
                    </form>
                </div>

                {/* Overlay Container */}
                <div className="overlay-container">
                    <div className="overlay">
                        <div className="overlay-panel overlay-left">
                            <h1>Welcome Back!</h1>
                            <p>To keep connected with us please login with your personal info</p>
                            <button className="ghost" onClick={() => setIsSignUp(false)}>Sign In</button>
                        </div>
                        <div className="overlay-panel overlay-right">
                            <h1>Hello, Friend!</h1>
                            <p>Enter your personal details and start journey with us</p>
                            <button className="ghost" onClick={() => setIsSignUp(true)}>Sign Up</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
