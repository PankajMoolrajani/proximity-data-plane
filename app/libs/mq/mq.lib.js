const amqp = require('amqplib')
const rabbitMqUrl = 'amqps://admin:2OHozAYqXBQBZiSkR4nPyWdhVDdhHd5y@rnbywa.stackhero-network.com:5671'


const sendToQueue = async (queue, msg) => {
  try {
    const connection = await amqp.connect(rabbitMqUrl)
    const channel = await connection.createChannel()
    channel.assertQueue(queue, {
      durable: true,
    })
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(msg)), {
      persistent: true,
    })
    setTimeout(() => {
      connection.close()
    }, 500)
  } catch (error) {
    console.log(error)
  }
}


module.exports = {
  sendToQueue: sendToQueue
}
