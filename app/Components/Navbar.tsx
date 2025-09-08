import React from "react";
import { Link } from "react-router-dom";

const Navbar = () => {
    return (
        <nav className="navbar">
            <Link to="/">
                <p>Resumind</p>
            </Link>
            <Link to="/upload" className = "primary-button w-fit">
                <p>Upload Resume</p>
            </Link>
        </nav>
    );
};

export default Navbar;
