import { Component } from 'react';

// Catches unexpected render-time exceptions (ADD §8). Expected pipeline
// failures use the Result contract and never reach here.
export default class RootErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected render error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="mx-auto max-w-md p-6 text-center">
          <h1 className="text-lg font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted">
            An unexpected error occurred. Please reload and try again.
          </p>
          <button
            onClick={this.handleReload}
            className="mt-4 inline-flex items-center rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:border-primary"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
