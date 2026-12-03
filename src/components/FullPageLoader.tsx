import { motion } from 'framer-motion'

export default function FullPageLoader() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-white z-50">
      <div className="relative w-32 h-32 flex items-center justify-center">
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-red-500 border-t-transparent"
          initial={{ rotate: 0 }}
          animate={{ rotate: 360 }}
          transition={{
            repeat: Infinity,
            duration: 1.5,
            ease: 'linear',
          }}
        />

        <div className="relative w-20 h-20 animate-pulse">
          <img
            src="/tietlogo.png"
            alt="TI Loader"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      <motion.p
        className="mt-6 text-lg text-red-600 font-semibold"
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ repeat: Infinity, duration: 2 }}
      >
        Loading Society Permissions Portal...
      </motion.p>
    </div>
  )
}
