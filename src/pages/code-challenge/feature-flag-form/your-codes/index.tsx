import Header from '#/components/features/header'
import { FlagEditor } from './components/flag-editor'

function YourCode() {
  return (
    <section>
      <Header
        title="Create Your Code Here"
        subTitle="คุณสามารถเขียนโค้ดของคุณได้ที่นี่และลบโค๊ดตัวอย่างทิ้งได้เลย"
      />
      <FlagEditor />
    </section>
  )
}

export default YourCode
