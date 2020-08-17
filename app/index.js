const express = require('express');
const request = require('request')
const app = express();
 
app.get('/', (req, res) => {
    res.send('Oh Hi There!');
    request.post('http://localhost:8181/v1/data/mxr/sample', { json: true }, (err, res, body) => {
      if (err) { return console.log(err); }
      console.log(body.url);
      // console.log(res)
      console.log(JSON.stringify(body));
    });
});
 


app.listen(80, () => console.log('Listening on port 80'));