import RoboticArm from './components/RoboticArm';
import './App.css';

function App() {
  return (
    <div className="App">
      <div className="info-panel">
        <h1>Роборука Манипулятор</h1>
        <p>Перемещайте мышь, чтобы управлять роборукой</p>
        <div className="controls">
          <small>5-звенная роборука с обратной кинематикой</small>
        </div>
      </div>
      <RoboticArm />
    </div>
  );
}

export default App;
