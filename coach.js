exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { messages, system } = JSON.parse(event.body);

    const allMessages = [];
    if (system) allMessages.push({ role: 'system', content: system });
    allMessages.push(...messages);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000); // 60 second timeout

    let response;
    try {
      response = await fetch('https://rangier-unstoutly-amina.ngrok-free.dev/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
          'User-Agent': 'FuelUpCoach/1.0'
        },
        body: JSON.stringify({
          model: 'llama3.2',
          messages: allMessages,
          stream: false
        }),
        signal: controller.signal
      });
    } catch(fetchErr) {
      clearTimeout(timeout);
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: `Fetch failed: ${fetchErr.message}` }),
      };
    }
    clearTimeout(timeout);

    const rawText = await response.text();
    const status = response.status;
    const contentType = response.headers.get('content-type') || 'none';

    if (!rawText || rawText.trim() === '') {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: `Empty response. Status: ${status}, Content-Type: ${contentType}` }),
      };
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch(parseErr) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: `Not JSON (${status}): ${rawText.substring(0, 300)}` }),
      };
    }

    const reply = data.message?.content || 'No response from model';
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: `Server error: ${err.message}` }),
    };
  }
};
