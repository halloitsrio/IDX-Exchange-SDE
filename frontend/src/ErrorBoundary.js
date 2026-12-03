import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) {
      return (
        <div className="status error" role="alert">
          <h2>Something went wrong</h2>
          <p>The page hit an unexpected error. You can try again or go back to the listings.</p>
          <button type="button" onClick={this.reset}>Try again</button>{" "}
          <button type="button" onClick={() => window.location.assign("/")}>Back to listings</button>
        </div>
      );
    }
    return this.props.children;
  }
}