import Head from 'next/head'
import '../styles/globals.css'
import { withBasePath } from '../utils/basePath'

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <title>张薇失联事件</title>
        <link rel="icon" href={withBasePath('/favico.ico')} />
      </Head>
      <Component {...pageProps} />
    </>
  )
}
