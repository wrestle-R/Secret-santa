import { lazy, Suspense, useEffect, useEffectEvent } from 'react'
import { BrowserRouter, Routes, Route, useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion as Motion } from 'framer-motion'
import Navbar from './components/Navbar'
import Winter from './components/Winter'
import Landing from './pages/Landing'
import { native, exchangePath } from './lib/platform'

const CreateGroup = lazy(() => import('./pages/CreateGroup'))
const Share = lazy(() => import('./pages/Share'))
const Reveal = lazy(() => import('./pages/Reveal'))

function NativeNavigation() {
  const navigate = useNavigate()
  const go = useEffectEvent((path, options) => navigate(path, options))
  useEffect(() => {
    let stopped = false
    const listeners = []
    import('@capacitor/app').then(async ({ App }) => {
      if (stopped) return
      const open = ({ url }) => {
        const path = exchangePath(url)
        if (!stopped && path && path !== window.location.pathname) go(path)
      }
      listeners.push(
        App.addListener('appUrlOpen', open),
        App.addListener('backButton', ({ canGoBack }) => {
          const modal = document.querySelector('dialog[open]')
          if (modal) modal.close()
          else if (canGoBack) window.history.back()
          else if (window.location.pathname !== '/') go('/', { replace: true })
          else App.exitApp()
        }),
      )
      const launch = await App.getLaunchUrl()
      if (launch) open(launch)
    })
    return () => {
      stopped = true
      listeners.forEach((listener) => listener.then((handle) => handle.remove()))
    }
  }, [])
}

function Pages() {
  const location = useLocation()
  // Unmount private pages immediately so a previous match cannot linger during navigation.
  const privatePage = /^\/(share|reveal)\//.test(location.pathname)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return (
    <>
      <Winter />
      <Navbar />
      <AnimatePresence key={privatePage ? location.pathname : 'public'} mode="wait">
        <Motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1], opacity: { duration: 0.17 } }}
          tabIndex="-1"
          onAnimationComplete={(state) => {
            if (state.opacity === 1 && document.activeElement === document.body)
              document.querySelector('main')?.focus({ preventScroll: true })
          }}
        >
          <Suspense fallback={<p role="status">Loading…</p>}>
            <Routes location={location}>
              <Route path="/" element={<Landing />} />
              <Route path="/create" element={<CreateGroup />} />
              <Route path="/share/:groupId" element={<Share />} />
              <Route path="/reveal/:assignmentId" element={<Reveal />} />
              <Route
                path="*"
                element={
                  <section className="paper center">
                    <h1>Page not found</h1>
                    <Link className="primary" to="/">
                      Back home
                    </Link>
                  </section>
                }
              />
            </Routes>
          </Suspense>
        </Motion.main>
      </AnimatePresence>
    </>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        {native && <NativeNavigation />}
        <Pages />
      </BrowserRouter>
    </MotionConfig>
  )
}
