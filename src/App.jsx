import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

//CSS
import "./App.css";

//Bootstrap
import "bootstrap/dist/css/bootstrap.min.css";

//Hooks
import { useEffect, useState } from "react";
import { useAuthentication } from "./hooks/Authentication/useAuthentication";

//Pages
import Home from "./pages/Home/Home";
import About from "./pages/About/About";
import Register from "./pages/Register/Register";
import Login from "./pages/Login/Login";
import Dashboard from "./pages/Dashboard/Dashboard";
import UserHome from "./pages/UserHome/UserHome";
import Planning from "./pages/Planning/Planning";
import BankSlipsUpload from "./pages/Uploads/BankSlipsUpload/BankSlipsUpload";
import CreditCardUpload from "./pages/Uploads/CreditCardUpload/CreditCardUpload";
import ManualEntry from "./pages/Uploads/ManualEntry/ManualEntry";

//Components
import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";

//Context
import { AuthProvider } from "./context/AuthContext";
import { FinancialDataProvider } from "./context/FinancialCOntext";

function App() {
  const [user, setUser] = useState(undefined);
  const { auth } = useAuthentication();

  const loadingUser = user === undefined;

  useEffect(() => {
    onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
  }, [auth]);

  if (loadingUser) {
    return <p>Carregando...</p>;
  }

  return (
    <>
      <AuthProvider value={{ user }}>
        <FinancialDataProvider>
        <BrowserRouter>
          <Navbar />
          <div className="container">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route
                path="/UserHome"
                element={user ? <UserHome /> : <Navigate to="/login" />}
              />
              <Route
                path="/planning"
                element={user ? <Planning /> : <Navigate to="/login" />}
              />
              <Route
                path="/dashboard"
                element={user ? <Dashboard /> : <Navigate to="/login" />}
              />
              <Route
                path="/uploads/bankslips"
                element={user ? <BankSlipsUpload /> : <Navigate to="/login" />}
              />
              <Route
                path="/uploads/creditcard"
                element={user ? <CreditCardUpload /> : <Navigate to="/login" />}
              />
              <Route
                path="/uploads/manualentry"
                element={user ? <ManualEntry /> : <Navigate to="/login" />}
              />
              <Route
                path="/register"
                element={!user ? <Register /> : <Navigate to="/" />}
              />
              <Route
                path="/login"
                element={!user ? <Login /> : <Navigate to="/" />}
              />
            </Routes>
          </div>
          <Footer />
        </BrowserRouter>
        </FinancialDataProvider>
      </AuthProvider>
    </>
  );
}

export default App;
