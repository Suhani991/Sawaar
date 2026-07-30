import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@contexts/AuthContext';
import { SocketProvider } from '@contexts/SocketContext';
import { ErrorBoundary } from '@components/ErrorBoundary';
import { CanonicalUrl } from '@components/seo/CanonicalUrl';
import { AppRoutes } from '@routes/index';

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <SocketProvider>
            <CanonicalUrl />
            <AppRoutes />
          </SocketProvider>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
