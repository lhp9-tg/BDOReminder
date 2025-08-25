import { useBDOTodos } from './hooks/useBDOTodos';
import { TodoSection } from './components/TodoSection';
import './App.css';

function App() {
  const {
    sections,
    toggleItem,
    resetSection,
    resetCard,
    getCardProgress
  } = useBDOTodos();

  return (
    <div className="app">
      <div className="app-container">
        <header className="app-header">
          <h1 className="app-title">BDO Todo List</h1>
        </header>

        <main className="app-main">
          {sections.map(section => (
            <TodoSection
              key={section.id}
              section={section}
              onToggleItem={toggleItem}
              onResetSection={resetSection}
              onResetCard={resetCard}
              getCardProgress={getCardProgress}
            />
          ))}
        </main>
      </div>
    </div>
  );
}

export default App;
