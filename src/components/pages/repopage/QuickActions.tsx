import { Button } from '@/components/ui/button'

function QuickActions({ sendMessage, isLoading }: { sendMessage: (message: string, queryType?: 'custom_query' | 'quick_action' | 'followup') => void, isLoading: boolean }) {
    // This component renders a set of buttons that trigger different actions when clicked.
    // Each button sends a specific message to the sendMessage function when clicked.
    return (
        <div className="QuickActions w-full overflow-x-auto px-5 py-2 font-thin">
            <div className="flex gap-2 whitespace-nowrap">
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("Summary of this repo?", "quick_action")}
                    disabled={isLoading}
                >
                    Summary
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("functionality of this repo?", "quick_action")}
                    disabled={isLoading}
                >
                    functionality
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("How to use this repo", "quick_action")}
                    disabled={isLoading}
                >
                    How to use
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("How to contribute to this repo", "quick_action")}
                    disabled={isLoading}
                >
                    How to contribute
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("How to install this repo", "quick_action")}
                    disabled={isLoading}
                >
                    How to install
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("What are the main features of this repo?", "quick_action")}
                    disabled={isLoading}
                >
                    Key Features
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("What are the dependencies and requirements?", "quick_action")}
                    disabled={isLoading}
                >
                    Dependencies
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("What is the project structure and architecture?", "quick_action")}
                    disabled={isLoading}
                >
                    Architecture
                </Button>
                <Button
                    className='py-1 px-2 rounded-full text-sm h-fit cursor-pointer font-normal'
                    variant={'outline'}
                    onClick={() => sendMessage("What are the best practices and coding standards?", "quick_action")}
                    disabled={isLoading}
                >
                    Best Practices
                </Button>

            </div>
        </div>
    )
}

export default QuickActions
