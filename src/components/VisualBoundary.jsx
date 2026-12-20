import React from 'react';
export default class VisualBoundary extends React.Component {
 state={error:null};
 static getDerivedStateFromError(error){return {error};}
 componentDidCatch(error,info){console.error('[NMLB visual]',this.props.label,error,info);}
 render(){if(!this.state.error)return this.props.children;return <section role="status" className="bp73-off"><strong>{this.props.label} temporarily unavailable</strong><small>Scoring is unaffected. {String(this.state.error.message||this.state.error)}</small><button type="button" onClick={()=>this.setState({error:null})}>Restart visual</button></section>;}
}
