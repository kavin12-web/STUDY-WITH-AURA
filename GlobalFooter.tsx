import React from 'react';

export const GlobalFooter: React.FC = () => {
  return (
    <footer
      className="mt-10 border-t py-6 text-center text-xs transition-colors no-print"
      style={{
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-secondary)',
      }}
    >
      <p className="font-semibold tracking-wide">Made with care by Kavin</p>
      <p className="mt-1 opacity-85">© 2026 STUDY WITH AURA. All rights reserved.</p>
    </footer>
  );
};
