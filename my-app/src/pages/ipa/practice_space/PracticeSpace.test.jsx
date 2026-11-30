import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import PracticeSpace from './PracticeSpace.jsx'

describe('PracticeSpace', () => {
  afterEach(cleanup)

  it('renders eight activity options with the first selected', () => {
    render(<PracticeSpace />)

    expect(screen.getByRole('heading', { name: 'Practice Space' })).toBeInTheDocument()
    expect(screen.getByLabelText('Choose an activity').options).toHaveLength(8)
    expect(screen.getByLabelText('Choose an activity')).toHaveValue('0')
  })

  it('switches between activity sections', async () => {
    const user = userEvent.setup()
    render(<PracticeSpace />)

    await user.selectOptions(screen.getByLabelText('Choose an activity'), '1')

    expect(screen.getByRole('region', { name: 'Activity #2: Consonant Map Drop' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Activity 2: Consonant Map Drop' })).toBeInTheDocument()
  })

  it('switches back to the first activity using the dropdown', async () => {
    const user = userEvent.setup()
    render(<PracticeSpace />)
    const picker = screen.getByLabelText('Choose an activity')

    await user.selectOptions(picker, '1')
    expect(screen.getByRole('region', { name: 'Activity #2: Consonant Map Drop' })).toBeInTheDocument()
    expect(picker).toHaveValue('1')

    await user.selectOptions(picker, '0')
    expect(picker).toHaveValue('0')
  })
})
