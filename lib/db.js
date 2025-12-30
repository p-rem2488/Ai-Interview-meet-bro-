import path from 'path';

const getDbPath = () => path.join(process.cwd(), 'data', 'users.json');

export function getUsers() {
    if (typeof window !== 'undefined') return [];

    const fs = require('fs');
    const dbPath = getDbPath();

    try {
        const fileData = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(fileData);
    } catch (error) {
        return [];
    }
}

export function addUser(user) {
    if (typeof window !== 'undefined') throw new Error('Server side only');

    const fs = require('fs');
    const dbPath = getDbPath();
    const users = getUsers();

    if (users.find(u => u.email === user.email)) {
        throw new Error('User already exists');
    }
    users.push(user);
    fs.writeFileSync(dbPath, JSON.stringify(users, null, 2));
    return user;
}

export function findUserByEmail(email) {
    const users = getUsers();
    return users.find(user => user.email === email);
}
