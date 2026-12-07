import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.js';
import { AuthProvider } from './context/AuthContext.js';
import { AppProvider } from './context/AppContext.js';
import { RegistrationProvider } from './context/RegistrationContext.js';
import { PasswordResetProvider } from './context/PasswordResetContext.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <RegistrationProvider>
            <PasswordResetProvider>
              <App />
            </PasswordResetProvider>
          </RegistrationProvider>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
