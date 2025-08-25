import React from 'react';
import type { TodoCard as TodoCardType } from '../hooks/useBDOTodos';
import './TodoCard.css';

interface TodoCardProps {
    card: TodoCardType;
    sectionId: string;
    onToggleItem: (sectionId: string, cardId: string, itemId: string) => void;
    onResetCard: (sectionId: string, cardId: string) => void;
    progress: { completed: number; total: number; percentage: number };
}

export const TodoCard: React.FC<TodoCardProps> = ({
    card,
    sectionId,
    onToggleItem,
    onResetCard,
    progress
}) => {
    return (
        <div className="todo-card">
            <div className="todo-card-header">
                <h3 className="todo-card-title">{card.title}</h3>
                <div className="todo-card-actions">
                    {progress.completed > 0 && (
                        <button
                            className="reset-button"
                            onClick={() => onResetCard(sectionId, card.id)}
                            title="Reset cette carte"
                        >
                            🔄
                        </button>
                    )}
                </div>
            </div>

            <div className="todo-groups">
                {(!card.groups || card.groups.length === 0) && (
                    <p className="empty-card">À construire...</p>
                )}
                {card.groups?.map(group => (
                    <div key={group.id} className="todo-group">
                        <h4 className="todo-group-title">
                            {group.title}
                            <span className="todo-group-count">
                                {group.items.filter(i => i.completed).length}/{group.items.length}
                            </span>
                        </h4>
                        <div className="todo-group-items">
                            {group.items.map(item => (
                                <label key={item.id} className="todo-item">
                                    <input
                                        type="checkbox"
                                        checked={item.completed}
                                        onChange={() => onToggleItem(sectionId, card.id, item.id)}
                                        className="todo-checkbox"
                                    />
                                    <span className={`todo-label ${item.completed ? 'completed' : ''}`}>
                                        {item.name}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
