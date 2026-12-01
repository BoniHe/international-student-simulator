import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Provider } from 'react-redux'
import { store } from './store'
import { ToastContainer } from './components/common/Toast'
import './index.css'
import './responsive.css'
import './visual-preview.css'
import './task-journal.css'
import App from './App'

const queryClient = new QueryClient()

const container = document.getElementById('root')

if (!container) {
  throw new Error("Root element with id 'root' not found")
}

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <App />
        <ToastContainer />
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
)
