import React from 'react'
import { Link } from 'react-router-dom'

export default function Landing() {
	return (
		<section className="max-w-7xl mx-auto px-4 py-16 grid gap-12 md:grid-cols-2 items-center">
			<div>
				<h1 className="text-4xl md:text-6xl font-bold tracking-tight">Collaborate. Code. Create.</h1>
				<p className="mt-4 text-lg opacity-80">Real-time collaborative coding with chat, multi-cursor, and built-in run.</p>
				<div className="mt-6">
					<Link to="/dashboard" className="btn btn-primary px-8 py-3 text-lg">Get Started</Link>
				</div>
			</div>
			<div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4">
				<div className="h-64 bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-900 dark:to-gray-800 rounded-md grid place-items-center">
					<p className="opacity-70">[Preview animation placeholder]</p>
				</div>
			</div>
		</section>
	)
}



