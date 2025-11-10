// server.js

const express = require('express');
const axios = require('axios');
const { parseStringPromise } = require('xml2js');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// 1. Add dotenv to load environment variables from a .env file
require('dotenv').config();

// Initialize Supabase Admin Client. It uses the secure environment variables.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const app = express();

// Define the port for your server
// It will use the PORT from your .env file or default to 3000
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Note: The body parsing logic you had for Netlify is generally not needed
// for a standard Express server, as `express.json()` handles it well.

const router = express.Router();

router.post('/tally-request', async (req, res) => {
    // 1. --- AUTHENTICATION ---
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: Missing or invalid token.' });
    }
    const token = authHeader.split(' ')[1];

    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
        return res.status(401).json({ error: 'Unauthorized: Invalid token.' });
    }
    
    console.log(`Request received for user: ${user.id}`);

    // 2. --- FETCH THE USER-SPECIFIC TALLY URL ---
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('link')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile || !profile.link) {
        console.error('Profile error:', profileError);
        return res.status(404).json({ error: "Could not find this user's Tally URL in the database." });
    }
    
    const tallyUrl = profile.link;
    const { xmlBody } = req.body;

    if (!xmlBody) {
        return res.status(400).json({ error: 'XML Body is required.' });
    }

    // 3. --- MAKE THE TALLY REQUEST ---
    try {
        const tallyResponse = await axios.post(tallyUrl, xmlBody, {
            headers: { 'Content-Type': 'application/xml' },
            timeout: 15000
        });

        const jsonResponse = await parseStringPromise(tallyResponse.data, {
            explicitArray: false, charkey: 'value', mergeAttrs: true,
        });

        res.status(200).json(jsonResponse);

    } catch (error) {
        console.error('Error contacting Tally server:', error.message);
        if (error.response) {
            res.status(error.response.status).json({ error: `Tally server responded with: ${error.response.statusText}` });
        } else if (error.code === 'ECONNABORTED') {
            res.status(504).json({ error: 'Connection to Tally server timed out.' });
        } else {
            res.status(500).json({ error: 'Failed to connect to Tally server.' });
        }
    }
});

app.use('/api', router);

// 2. Remove the serverless handler and add app.listen
app.listen(PORT, () => {
  console.log(`Server is running successfully on http://localhost:${PORT}`);
});