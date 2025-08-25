import React from 'react';
import { TodoCard } from './TodoCard';
import type { TodoSection as TodoSectionType } from '../hooks/useBDOTodos';
import './TodoSection.css';

interface TodoSectionProps {
    section: TodoSectionType;
    onToggleItem: (sectionId: string, cardId: string, itemId: string) => void;
    onResetSection: (sectionId: string) => void;
    onResetCard: (sectionId: string, cardId: string) => void;
    getCardProgress: (sectionId: string, cardId: string) => { completed: number; total: number; percentage: number };
}

export const TodoSection: React.FC<TodoSectionProps> = ({
    section,
    onToggleItem,
    onResetSection,
    onResetCard,
    getCardProgress
}) => {
    const completedItems = section.cards.reduce((sum, card) =>
        sum + card.groups.reduce((gSum, g) => gSum + g.items.filter(i => i.completed).length, 0)
    , 0);

    return (
        <div className="todo-section">
            <div className="todo-section-header">
                <div className="section-title-row">
                    <h2 className="todo-section-title">{section.title}</h2>
                    {completedItems > 0 && (
                        <button
                            className="section-reset-button"
                            onClick={() => onResetSection(section.id)}
                            title={`Reset toute la section ${section.title}`}
                        >
                            🔄 Reset Section
                        </button>
                    )}
                </div>
            </div>

            <div className="todo-cards-grid">
                {section.cards.map(card => (
                    <TodoCard
                        key={card.id}
                        card={card}
                        sectionId={section.id}
                        onToggleItem={onToggleItem}
                        onResetCard={onResetCard}
                        progress={getCardProgress(section.id, card.id)}
                    />
                ))}
            </div>
        </div>
    );
};
