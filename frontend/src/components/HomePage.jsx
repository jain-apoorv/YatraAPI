import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";
import Footer from "./Footer";

const HomePage = () => {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("yatra-theme") === "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", darkMode ? "dark" : "light");
    localStorage.setItem("yatra-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  return (
    <div className="app-container">
      <Navbar darkMode={darkMode} onToggleDarkMode={() => setDarkMode((current) => !current)} />
      <div className="main-container">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
};

export default HomePage;
