import { useState, useEffect } from 'react';

export interface TodoItem {
    id: string;
    name: string;
    completed: boolean;
}

export interface TodoGroup {
    id: string;
    title: string;
    items: TodoItem[];
}

export interface TodoCard {
    id: string;
    title: string;
    groups: TodoGroup[];
}

export interface TodoSection {
    id: string;
    title: string;
    cards: TodoCard[];
}

const DEFAULT_DATA: TodoSection[] = [
    {
        id: 'lifeskill',
        title: 'Lifeskill',
        cards: [
            {
                id: 'setup-peche',
                title: 'Setup pêche',
                groups: [
                    {
                        id: 'consommables',
                        title: 'Consommables',
                        items: [
                            { id: 'repas-balacs', name: 'Repas de Balacs', completed: false }
                        ]
                    },
                    {
                        id: 'gear',
                        title: 'Gear',
                        items: [
                            { id: 'coeur-khan', name: 'Cœur de Khan', completed: false },
                            { id: 'tenue-peche', name: 'Tenue de pêche', completed: false },
                            { id: 'chaise-peche', name: 'Chaise de pêche', completed: false },
                            { id: 'sac-peche', name: 'Sac à dos de pêche', completed: false },
                            { id: 'canne-peche', name: 'Canne à pêche 100% durabilité', completed: false },
                            { id: 'lifestone-peche', name: 'Lifestone pêche', completed: false },
                            { id: 'cristaux-xp-peche', name: 'Cristaux XP', completed: false }
                        ]
                    },
                    {
                        id: 'buffs',
                        title: 'Buffs',
                        items: []
                    },
                    {
                        id: 'pets',
                        title: 'Pets',
                        items: [{ id: 'pets', name: 'Pets', completed: false }]
                    }
                ]
            },
            {
                id: 'setup-gathering',
                title: 'Setup Gathering',
                groups: [
                    {
                        id: 'consommables',
                        title: 'Consommables',
                        items: [
                            { id: 'repas-lifeskill', name: 'Repas Lifeskill', completed: false },
                            { id: 'elixir-verdure', name: 'Élixir Verdure', completed: false },
                            { id: 'parfum-spirit', name: 'Parfum Spirit', completed: false },
                            { id: 'potions-energie', name: 'Potions d\'énergie', completed: false }
                        ]
                    },
                    {
                        id: 'gear',
                        title: 'Gear',
                        items: [
                            { id: 'treant', name: 'Tréant', completed: false },
                            { id: 'costume-gathering', name: 'Costume Gathering', completed: false },
                            { id: 'tenue-gathering', name: 'Tenue de Gathering', completed: false },
                            { id: 'lifestone-herisson', name: 'Lifestone Hérisson', completed: false },
                            { id: 'cristaux-xp-gathering', name: 'Cristaux XP', completed: false }
                        ]
                    },
                    {
                        id: 'buffs',
                        title: 'Buffs',
                        items: [
                            { id: 'buff-tente-lifeskill', name: 'Buff tente Lifeskill', completed: false },
                            { id: 'agris', name: '+/- Agris', completed: false }
                        ]
                    },
                    {
                        id: 'pets',
                        title: 'Pets',
                        items: [{ id: 'pets-herisson', name: 'Pets Hérisson', completed: false }]
                    }
                ]
            },
            {
                id: 'setup-cuisine',
                title: 'Setup Cuisine',
                groups: [
                    {
                        id: 'consommables',
                        title: 'Consommables',
                        items: [
                            { id: 'repas-lifeskill-cuisine', name: 'Repas Lifeskill', completed: false },
                            { id: 'elixir-verdure-cuisine', name: 'Élixir de verdure', completed: false }
                        ]
                    },
                    {
                        id: 'gear',
                        title: 'Gear',
                        items: [
                            { id: 'coeur-khan-cuisine', name: 'Cœur de Khan', completed: false },
                            { id: 'costume-cuisine', name: 'Costume de cuisine', completed: false },
                            { id: 'tenue-cuisine', name: 'Tenue de cuisine', completed: false },
                            { id: 'louche-cuisine', name: 'Louche', completed: false },
                            { id: 'sac-cuisine', name: 'Sac à dos de cuisine', completed: false },
                            { id: 'lifestone-cuisine', name: 'Lifestone Cuisine', completed: false },
                            { id: 'cristaux-maitrise-cuisine', name: 'Cristaux Maitrise', completed: false }
                        ]
                    },
                    { id: 'buffs', title: 'Buffs', items: [] },
                    { id: 'pets', title: 'Pets', items: [] }
                ]
            }
        ]
    },
    {
        id: 'pve',
        title: 'PVE',
        cards: [
            { id: 'setup-pve', title: 'Setup PVE (à construire)', groups: [] }
        ]
    }
];

export const useBDOTodos = () => {
    const [sections, setSections] = useState<TodoSection[]>(() => {
        const saved = localStorage.getItem('bdo-todos');
        if (!saved) return DEFAULT_DATA;
        try {
            const parsed: TodoSection[] = JSON.parse(saved);
            // Migration: add cuisine card if missing
            // Migration 1: add cuisine card if missing (legacy before groups)
            const lifeskill = parsed.find(s => s.id === 'lifeskill');
            if (lifeskill && lifeskill.cards && !lifeskill.cards.find(c => c.id === 'setup-cuisine')) {
                lifeskill.cards.push(DEFAULT_DATA[0].cards.find(c => c.id === 'setup-cuisine')!);
            }

            // Migration 2: transform legacy flat items -> grouped structure
            parsed.forEach(section => {
                section.cards.forEach((card: any) => {
                    if (card.items && !card.groups) {
                        // classify each item id into a group
                        const toGroup = (itemId: string): string => {
                            const consommables = ['repas', 'elixir', 'parfum', 'potions'];
                            const buffs = ['agris', 'buff-tente'];
                            const pets = ['pets'];
                            if (consommables.some(k => itemId.includes(k))) return 'consommables';
                            if (buffs.some(k => itemId.includes(k))) return 'buffs';
                            if (pets.some(k => itemId.includes(k))) return 'pets';
                            return 'gear';
                        };
                        const groupsMap: Record<string, TodoGroup> = {};
                        card.items.forEach((it: TodoItem) => {
                            const g = toGroup(it.id);
                            if (!groupsMap[g]) {
                                const titles: Record<string, string> = { consommables: 'Consommables', gear: 'Gear', buffs: 'Buffs', pets: 'Pets' };
                                groupsMap[g] = { id: g, title: titles[g] || g, items: [] };
                            }
                            groupsMap[g].items.push(it);
                        });
                        card.groups = Object.values(groupsMap);
                        delete card.items;
                    }
                });
            });
            return parsed;
        } catch {
            return DEFAULT_DATA;
        }
    });

    // Sauvegarder dans localStorage à chaque changement
    useEffect(() => {
        localStorage.setItem('bdo-todos', JSON.stringify(sections));
    }, [sections]);

    const toggleItem = (sectionId: string, cardId: string, itemId: string) => {
        setSections(prev => prev.map(section =>
            section.id === sectionId
                ? {
                    ...section,
                    cards: section.cards.map(card =>
                        card.id === cardId
                            ? {
                                ...card,
                                groups: card.groups.map(group => ({
                                    ...group,
                                    items: group.items.map(item =>
                                        item.id === itemId ? { ...item, completed: !item.completed } : item
                                    )
                                }))
                            }
                            : card
                    )
                }
                : section
        ));
    };

    const resetSection = (sectionId: string) => {
        setSections(prev => prev.map(section =>
            section.id === sectionId
                ? {
                    ...section,
                    cards: section.cards.map(card => ({
                        ...card,
                        groups: card.groups.map(g => ({
                            ...g,
                            items: g.items.map(item => ({ ...item, completed: false }))
                        }))
                    }))
                }
                : section
        ));
    };

    const resetCard = (sectionId: string, cardId: string) => {
        setSections(prev => prev.map(section =>
            section.id === sectionId
                ? {
                    ...section,
                    cards: section.cards.map(card =>
                        card.id === cardId
                            ? {
                                ...card,
                                groups: card.groups.map(g => ({
                                    ...g,
                                    items: g.items.map(item => ({ ...item, completed: false }))
                                }))
                            }
                            : card
                    )
                }
                : section
        ));
    };

    const getCardProgress = (sectionId: string, cardId: string) => {
        const section = sections.find(s => s.id === sectionId);
        const card = section?.cards.find(c => c.id === cardId);
        if (!card) return { completed: 0, total: 0, percentage: 0 };
        const allItems = card.groups.flatMap(g => g.items);
        if (allItems.length === 0) return { completed: 0, total: 0, percentage: 0 };
        const completed = allItems.filter(i => i.completed).length;
        const total = allItems.length;
        const percentage = Math.round((completed / total) * 100);

        return { completed, total, percentage };
    };

    return {
        sections,
        toggleItem,
        resetSection,
        resetCard,
        getCardProgress
    };
};
