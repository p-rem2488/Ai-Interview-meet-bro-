import { addUser } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export default function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    const { email, password, name } = req.body;
    console.log("Register API called with:", { email, name });

    if (!email || !password || !name) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    try {
        const newUser = {
            id: uuidv4(),
            email,
            password,
            name,
        };

        addUser(newUser);
        res.status(201).json({ message: 'User created successfully', user: { email, name } });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}
