import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode; onReturn: () => void }
type State = { failed: boolean }

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State { return { failed: true } }

  componentDidCatch(error: Error, info: ErrorInfo) { console.error('No se pudo cargar la escena 3D', error, info) }

  render() {
    if (!this.state.failed) return this.props.children
    return <section className="scene-error" role="alert">
      <h2>No se pudo cargar la escena 3D</h2>
      <p>Comprueba tu conexión o el soporte WebGL del navegador. Puedes regresar al Nexus o recargar para intentar nuevamente.</p>
      <button className="room-action" type="button" onClick={() => { this.props.onReturn(); this.setState({ failed: false }) }}>Volver al Nexus</button>{' '}
      <button className="room-action secondary" type="button" onClick={() => window.location.reload()}>Recargar e intentar de nuevo</button>
    </section>
  }
}
