const { strictEqual } = require('node:assert/strict')
const { createCanvas } = require('@napi-rs/canvas')
const { Chart, LinearScale, Tooltip } = require('chart.js')

Chart.register(LinearScale, Tooltip)

// side-effects
const { index } = require('chartjs-chart-treemap')
strictEqual(typeof index, 'function')

const canvas = createCanvas(300, 320)
const ctx = canvas.getContext('2d')

module.exports = new Chart(ctx, {
  data: {
    datasets: [
      {
        data: [6, 6, 4, 3, 2, 2, 1],
      },
    ],
  },
  type: 'treemap',
})
