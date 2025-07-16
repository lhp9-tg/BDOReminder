import { getDatabase } from './database.js';

async function seedDatabase() {
    try {
        const db = await getDatabase();

        console.log('🌱 Génération des données de test...');

        // Session 1 - Terminée (créée il y a 2 heures)
        const session1StartTime = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(); // Il y a 2h
        const session1EndTime = new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(); // Il y a 1h
        const session1CreatedAt = new Date(Date.now() - 2 * 60 * 60 * 1000 - 5 * 60 * 1000).toISOString(); // Il y a 2h05min

        const session1Result = await db.run(`
            INSERT INTO grind_sessions (start_time, end_time, total_duration, location, is_active, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [session1StartTime, session1EndTime, 3600, 'tshira-ruins', 0, session1CreatedAt]); // 1 heure (3600s)

        const session1Id = session1Result.lastID;
        console.log(`✅ Session 1 créée (ID: ${session1Id}) - Terminée`);

        // Loot items pour session 1
        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session1Id, 'Viande de serpent', 45, 0]);

        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session1Id, 'Viande de scorpion', 32, 0]);

        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session1Id, 'Gemme noire', 12, 0]);

        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session1Id, 'Éclat de cristal noir tranchant', 3, 0]);

        // Buff state Agris pour session 1
        await db.run(`
            INSERT INTO buff_states (session_id, buff_name, is_active)
            VALUES (?, ?, ?)
        `, [session1Id, 'agris', 1]);

        console.log(`📦 Loot ajouté pour Session 1`);

        // Session 2 - Terminée (créée il y a 1 heure)
        const session2StartTime = new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(); // Il y a 1h
        const session2EndTime = new Date(Date.now() - 30 * 60 * 1000).toISOString(); // Il y a 30min
        const session2CreatedAt = new Date(Date.now() - 1 * 60 * 60 * 1000 - 5 * 60 * 1000).toISOString(); // Il y a 1h05min

        const session2Result = await db.run(`
            INSERT INTO grind_sessions (start_time, end_time, total_duration, location, is_active, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [session2StartTime, session2EndTime, 1800, 'tshira-ruins', 0, session2CreatedAt]); // 30 minutes (1800s)

        const session2Id = session2Result.lastID;
        console.log(`✅ Session 2 créée (ID: ${session2Id}) - Terminée`);

        // Loot items pour session 2
        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session2Id, 'Viande de serpent', 23, 0]);

        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session2Id, 'Gemme noire', 8, 0]);

        console.log(`📦 Loot ajouté pour Session 2`);

        // Session 3 - EN COURS (démarrée il y a 15 minutes)
        const session3StartTime = new Date(Date.now() - 15 * 60 * 1000).toISOString(); // Il y a 15min
        const session3CreatedAt = new Date(Date.now() - 15 * 60 * 1000 - 1 * 60 * 1000).toISOString(); // Il y a 16min

        const session3Result = await db.run(`
            INSERT INTO grind_sessions (start_time, total_duration, location, is_active, created_at)
            VALUES (?, ?, ?, ?, ?)
        `, [session3StartTime, 900, 'tshira-ruins', 1, session3CreatedAt]); // 15 minutes (900s), session active

        const session3Id = session3Result.lastID;
        console.log(`✅ Session 3 créée (ID: ${session3Id}) - EN COURS`);

        // Loot items pour session 3 (en cours)
        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session3Id, 'Viande de serpent', 15, 0]);

        await db.run(`
            INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
            VALUES (?, ?, ?, ?)
        `, [session3Id, 'Viande de scorpion', 8, 0]);

        console.log(`📦 Loot ajouté pour Session 3 (active)`);

        // Ajouter plus de sessions pour avoir 2 pages (sessions 4 à 12)
        console.log('📦 Ajout de sessions supplémentaires...');

        for (let i = 4; i <= 12; i++) {
            const hoursAgo = 3 + (i - 4) * 2; // Sessions plus anciennes
            const sessionStartTime = new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
            const sessionEndTime = new Date(Date.now() - (hoursAgo - 1) * 60 * 60 * 1000).toISOString();
            const sessionCreatedAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000 - 5 * 60 * 1000).toISOString();

            const sessionResult = await db.run(`
                INSERT INTO grind_sessions (start_time, end_time, total_duration, location, is_active, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [sessionStartTime, sessionEndTime, 3600, 'tshira-ruins', 0, sessionCreatedAt]);

            const sessionId = sessionResult.lastID;

            // Ajouter quelques loot items aléatoires
            const items = ['Viande de serpent', 'Viande de scorpion', 'Gemme noire', 'Éclat de cristal noir tranchant'];
            const numItems = Math.floor(Math.random() * 3) + 1; // 1 à 3 items

            for (let j = 0; j < numItems; j++) {
                const randomItem = items[Math.floor(Math.random() * items.length)];
                const quantity = Math.floor(Math.random() * 50) + 10; // 10 à 60

                await db.run(`
                    INSERT INTO loot_items (session_id, item_name, quantity, agris_used)
                    VALUES (?, ?, ?, ?)
                `, [sessionId, randomItem, quantity, 0]);
            }

            // Ajouter Agris aléatoirement (30% de chance)
            if (Math.random() < 0.3) {
                await db.run(`
                    INSERT INTO buff_states (session_id, buff_name, is_active)
                    VALUES (?, ?, ?)
                `, [sessionId, 'agris', 1]);
            }

            console.log(`✅ Session ${i} créée (ID: ${sessionId})`);
        }

        console.log('🎉 Données de test générées avec succès !');
        console.log('📊 Résumé :');
        console.log(`   - Session ${session1Id}: Terminée (1h) avec Agris activé`);
        console.log(`   - Session ${session2Id}: Terminée (30min)`);
        console.log(`   - Session ${session3Id}: EN COURS (15min)`);
        console.log(`   - Sessions 4-12: Sessions supplémentaires pour la pagination`);

    } catch (error) {
        console.error('❌ Erreur lors de la génération des données:', error);
    }
}

// Exécuter le script
seedDatabase().then(() => {
    console.log('Script terminé');
    process.exit(0);
}).catch(error => {
    console.error('Erreur fatale:', error);
    process.exit(1);
});
