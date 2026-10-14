// maxWorkers capped — matches LightCycles' own jest.config.cjs: Jest's default worker count
// reliably triggers "A worker process has failed to exit gracefully" on this machine under
// contention from other concurrent dev sessions; --detectOpenHandles finds no real leak.
module.exports = require('@infinitetoken/jest-config/expo')({ overrides: { maxWorkers: '50%' } })
