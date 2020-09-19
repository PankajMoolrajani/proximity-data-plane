const express = require('express');
const request = require('request')
const app = express();
 
app.post('/', (req, res) => {
    res.send('Oh Hi There!');
    request.post('http://localhost:8181/v1/data/mxr/sample', { json: {input: {flow: 'REQUEST'}} }, (err, res, body) => {
      if (err) { return console.log(err); }
      // console.log(res)
      console.log(JSON.stringify(body));
    });
});
 


app.listen(80, () => console.log('Listening on port 80'));