// In netlify/functions/server.js

const express = require('express');
const axios = require('axios');
const { parseStringPromise } = require('xml2js');
const serverless = require('serverless-http');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase Admin Client. It uses the secure environment variables.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const app = express();

// Middleware
app.use(cors());
// IMPORTANT: Keep express.json() for cases where parsing works automatically.
app.use(express.json());

const router = express.Router();

router.post('/tally-request', async (req, res) => {
    let requestBody = req.body;

    // --- CORRECTED: RE-INTRODUCING YOUR ROBUST BODY PARSING ---
    // This handles cases where the body is not automatically parsed by the serverless environment.
    if (typeof requestBody === 'string' && requestBody.length > 0) {
        console.log("req.body is a string. Manually parsing it now.");
        try {
            requestBody = JSON.parse(requestBody);
        } catch (e) {
            console.error("Failed to manually parse string body:", e);
            return res.status(400).json({ error: 'Invalid JSON format in string body.' });
        }
    } else if (Buffer.isBuffer(requestBody)) {
        console.log("req.body is a Buffer. Manually parsing it now.");
        try {
            requestBody = JSON.parse(requestBody.toString());
        } catch (e) {
            console.error("Failed to manually parse buffer:", e);
            return res.status(400).json({ error: 'Invalid JSON format in buffer body.' });
        }
    }
    // --- END CORRECTION ---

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
    // Now we destructure from the correctly parsed `requestBody`
    const { xmlBody } = requestBody;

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

module.exports.handler = serverless(app);