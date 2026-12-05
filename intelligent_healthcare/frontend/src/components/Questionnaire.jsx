import React, { useState } from 'react';
import './Questionnaire.css';

function Questionnaire({ onComplete, onBack, error, loading }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    symptoms: '',
    duration: '',
    severity: ''
  });

  const questions = [
    {
      id: 'symptoms',
      question: 'What symptoms are you experiencing?',
      type: 'textarea',
      placeholder: 'e.g., fever, headache, cough, body aches...'
    },
    {
      id: 'duration',
      question: 'How long have you had these symptoms?',
      type: 'select',
      options: ['Less than 24 hours', '1-3 days', '4-7 days', 'More than a week', 'More than a month']
    },
    {
      id: 'severity',
      question: 'How severe are your symptoms? (1-10)',
      type: 'select',
      options: ['1 - Very Mild', '2', '3', '4', '5 - Moderate', '6', '7', '8', '9', '10 - Very Severe']
    }
  ];

  const currentQuestion = questions[step];

  const handleNext = () => {
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      onComplete(answers);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    } else {
      onBack();
    }
  };

  const handleChange = (value) => {
    setAnswers({ ...answers, [currentQuestion.id]: value });
  };

  const isAnswered = answers[currentQuestion.id] && answers[currentQuestion.id].trim() !== '';
  const progress = ((step + 1) / questions.length) * 100;

  return (
    <div className="questionnaire-wrapper">
      <div className="questionnaire-container">
        <button onClick={handleBack} className="back-btn">← Back</button>
        
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
        
        <div className="question-counter">
          Question {step + 1} of {questions.length}
        </div>
        
        <h2 className="question-text">{currentQuestion.question}</h2>
        {error && <p className="error-message" role="alert">{error}</p>}
        
        <div className="answer-section">
          {currentQuestion.type === 'textarea' && (
            <textarea
              value={answers[currentQuestion.id]}
              onChange={(e) => handleChange(e.target.value)}
              placeholder={currentQuestion.placeholder}
              rows="5"
            />
          )}
          
          {currentQuestion.type === 'select' && (
            <select
              value={answers[currentQuestion.id]}
              onChange={(e) => handleChange(e.target.value)}
            >
              <option value="">Select an option</option>
              {currentQuestion.options.map((option, i) => (
                <option key={i} value={option}>{option}</option>
              ))}
            </select>
          )}
          
        </div>
        
        <button 
          className="next-btn" 
          onClick={handleNext}
          disabled={loading || !isAnswered}
        >
          {loading ? 'Saving securely...' : (step === questions.length - 1 ? 'Get Results' : 'Next')}
        </button>
      </div>
    </div>
  );
}

export default Questionnaire;
