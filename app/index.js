const express = require('express');
const app = express();
 
app.get('/', (req, res) => {
    res.send('Oh Hi There!');
});
 
app.listen(80, () => console.log('Listening on port 80'));