import React from 'react'

/**
 * ErrorBoundary - Captura errores en el árbol de componentes React
 * @component
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="page">
          <section className="board">
            <p className="status error">
              ⚠️ Error al renderizar el gráfico. Por favor, recarga la página.
            </p>
          </section>
        </main>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
