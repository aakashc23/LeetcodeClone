import React from 'react';

/**
 * Suspense fallback: a slim gold progress bar pinned to the top of the
 * viewport plus a delayed spinner (so fast chunk loads never flash).
 */
const RouteProgress: React.FC = () => (
  <>
    <div className="ct-progress" role="progressbar" aria-label="Loading page" aria-busy="true">
      <span />
    </div>
    <div className="min-h-[60vh] flex items-center justify-center ct-delayed-in" role="status" aria-label="Loading">
      <div className="gold-spinner h-10 w-10" />
    </div>
  </>
);

export default RouteProgress;
