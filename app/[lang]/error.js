'use client';

import { useParams } from 'next/navigation';
import { Component, Suspense, lazy } from 'react';

import PlainError, { reload } from '../components/PlainError.jsx';
import { ERROR_COPY } from '../lib/error-copy.js';

/* What a reader sees when a page breaks while it is shown. Every page loads this file up front, so the full form, with
   the header, the footer and the picture, loads only when it is needed. The plain form stands in when that load fails
   (no network, or a deploy that replaced the files) and when the full form breaks too: the header or the footer may be
   what broke the page. A fault in the layout around the page goes to app/global-error.js. */
const ErrorView = lazy(() => import('../components/ErrorView.jsx').catch(() => ({ default: PlainError })));

class OrPlain extends Component {
  state = { broke: false };

  static getDerivedStateFromError() {
    return { broke: true };
  }

  render() {
    return this.state.broke ? this.props.plain : this.props.children;
  }
}

export default function ErrorPage({ onRetry = reload }) {
  const { lang } = useParams();
  const known = Object.hasOwn(ERROR_COPY, lang) ? lang : 'en';
  return (
    <OrPlain plain={<PlainError lang={known} onRetry={onRetry} />}>
      <Suspense fallback={null}>
        <ErrorView lang={known} onRetry={onRetry} />
      </Suspense>
    </OrPlain>
  );
}
