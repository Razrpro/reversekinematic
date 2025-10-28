import RoboticArm from './components/RoboticArm';
import './App.css';

function App() {
  return (
    <div className="App">
      <div className="info-panel">
        <h1>Двойные Манипуляторы</h1>
        <p>Два промышленных робота работают синхронно</p>
        <div className="controls">
          <small>🔵 Левый манипулятор (синий)</small><br/>
          <small>🟠 Правый манипулятор (оранжевый)</small><br/>
          <small>🎯 Общая цель (красная)</small>
        </div>
      </div>
      <RoboticArm />
    </div>
  );
}

export default App;
