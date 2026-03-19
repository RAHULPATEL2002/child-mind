import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';
import ClinicalEthicsDisclaimer from './ClinicalEthicsDisclaimer';

const Footer = () => {
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h3>ChildMind</h3>
            <p>Nurturing Child Well-Being</p>
          </div>
          <div className="footer-section">
            <h4>Resources</h4>
            <ul>
              <li><Link to="/articles">Expert Articles</Link></li>
              <li><Link to="/professionals">Find Professionals</Link></li>
              <li><Link to="/forum">Community Forum</Link></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Contact</h4>
            <ul>
              <li><a href="mailto:rahulpatelanuppur@gmail.com">Email: rahulpatelanuppur@gmail.com</a></li>
              <li><a href="tel:+916263455619">Phone: +91 62634 55619</a></li>
            </ul>
          </div>
        </div>
        
        {/* Clinical Ethics Disclaimer */}
        <ClinicalEthicsDisclaimer />
        
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} ChildMind. All rights reserved.</p>
          <p className="footer-disclaimer">
            This platform does not replace licensed medical care.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;






