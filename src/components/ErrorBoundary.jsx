import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-sand p-6">
          <div className="bg-white rounded-2xl shadow-lg border border-sand-300 p-8 max-w-md w-full text-center">
            <div className="text-5xl mb-4">😵</div>
            <h2 className="text-2xl font-bold text-dark mb-2">Algo deu errado</h2>
            <p className="text-sand-500 mb-6">
              Ocorreu um erro inesperado. Tente recarregar a página.
            </p>
            <button
              onClick={this.handleReload}
              className="bg-ocean text-white px-6 py-3 rounded-xl font-medium hover:bg-ocean-600 transition-all"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
