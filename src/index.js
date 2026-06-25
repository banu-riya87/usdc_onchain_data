const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');
const killPort = require('kill-port');
const { callRpc } = require('./config/getContract');
const { Interface } = require('ethers');

require('dotenv').config();

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3001;

const USDC_ADDRESS = '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d'; 
const USDC_ABI = require('./contract/USDC_ABI.json');
const USDC_PROXY_INTERFACE = new Interface(USDC_ABI);
 
// Query both proxy-specific and ERC-20 fields 
const BanuApiTestKeys = ['name', 'symbol','getOwner'];

const safeCallUsdc = async (method) => {
  try {
    // Try proxy ABI first, fall back to ERC-20 ABI when method not present
    let iface = USDC_PROXY_INTERFACE;
    let data;

    try {
      data = iface.encodeFunctionData(method);
      console.log(data);
    } catch (e) {
        console.error(`USDC ${method} read failed: method not found in ABI`);
        return null;

      }

    const raw = await callRpc('bsc', 'eth_call', [{ to: USDC_ADDRESS, data }, 'latest']);
    if (!raw || raw === '0x') return null;

    const decoded = iface.decodeFunctionResult(method, raw);
    return decoded.length === 1 ? decoded[0] : decoded;
  } catch (error) {
    console.error(`USDC ${method} read failed:`, error.message || error);
    return null;
  }
};

app.get('/api/BanuApiTest', async (req, res, next) => {
  try {
    const result = {};
    for (const key of BanuApiTestKeys) {
      result[key] = await safeCallUsdc(key);
    }

    const response = {
      chain: 'bsc',
      contract: USDC_ADDRESS,
      fetchedAt: new Date().toISOString(),
      data: result,
    };

    console.log('BanuApiTest result:', response);
    res.json(response);
  } catch (error) {
    next(error);
  }
});

const checkPort = async (port, maxPort = 65535) => {

    if (port > maxPort) {
        throw new Error("No available ports found");
    }

    try {
        await killPort(port, "tcp");
        await killPort(port, "udp");
        return port;
    } catch (err) {
        return checkPort(port + 1, maxPort);
    }
};

(async () => {
    const safePort = await checkPort(PORT);
    const getPort = (await import('get-port')).default; // dynamic import
    const final_port = await getPort({ port: safePort });

    console.log(`Port ${final_port} is free. Ready to start server.`);

    // Middleware
    app.use(cors({ origin: `http://localhost:${final_port}` }));
    app.use(express.json());
    app.use(morgan('dev'));

    // Routes
    app.use('/api/items', require('./routes/items'));
    app.use('/api/stats', require('./routes/stats'));

    require('./config/dbHandler.js').connect();

    /**
     * @route    [HTTP_METHOD] /api/endpoint
     * @desc     [Short summary of what this endpoint does, e.g., Reads or sets value in smart contract]
     * @author   [Your Name]
     * @access   [public/private/auth-required]
     * @param    {Request}  req  - Express request object. [Describe relevant body/query/params fields]
     * @param    {Response} res  - Express response object.
     * @returns  {JSON}          [Describe the JSON structure returned]
     * @throws   [Error conditions, e.g., 400 on invalid input, 500 on contract failure]
     *
     * @example
     * // Example request
     * curl -X POST http://localhost:3001/contract/value -H "Content-Type: application/json" -d '{"value": 42}'
     *
     * // Example response
     * {
     *   "message": "Value updated",
     *   "txHash": "0x..."
     * }
     */

    // Serve static files in production
    if (process.env.NODE_ENV === 'production') {
        app.use(express.static('client/build'));
        app.get('*', (req, res) => {
            res.sendFile(path.resolve(__dirname, 'client', 'build', 'index.html'));
        });
    }

    // Start server
    app.listen(final_port, () => {
        console.log(`Backend running on http://localhost:${final_port}`);
    });
})();