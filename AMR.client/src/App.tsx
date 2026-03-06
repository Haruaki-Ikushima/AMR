import './App.css';
import { AuthProvider } from './contexts/AuthContext';
import { MainRouter } from './routes/MainRouter';

function App() {
  return (
    <AuthProvider>
      <MainRouter />
    </AuthProvider>
  );
}

export default App;
