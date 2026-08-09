import React from 'react';
import styled from 'styled-components';

interface CardProps {
  code?: string;
  message?: string;
  buttonText?: string;
  onButtonClick?: () => void;
  buttonHref?: string;
  details?: string[];
}

const ErrorCard: React.FC<CardProps> = ({
  code = "404",
  message = "Nothing to see here.",
  buttonText = "Go Home",
  onButtonClick,
  buttonHref = "/",
  details
}) => {
  let displayCode = code;
  let autoDetails = details;

  const upperCode = String(code).toUpperCase();

  // Map technical or long validation error codes to clean, human-friendly background displays
  if (upperCode.includes("MISSING") || upperCode.includes("VALIDATION") || upperCode.includes("WRONG")) {
    displayCode = "WRONG FILE";
    if (!autoDetails) {
      autoDetails = [
        "Required Process 1 Columns: SL.NO, PART NO, PART NAME, MODEL, PACK QTY, LENGTH, BREADTH, HEIGHT",
        "Required Process 2 Columns: S.NO, PART NO, Description, BIN/Trolley, QTY, STORE, POC Point",
        "Please check your Excel headers and verify they match the exact column names above.",
        "Ensure the file is not corrupted, is a valid .xlsx or .xls, and contains data rows on the first sheet."
      ];
    }
  } else if (upperCode.includes("EMPTY")) {
    displayCode = "EMPTY FILE";
    if (!autoDetails) {
      autoDetails = [
        "The selected Excel sheet contains no data rows.",
        "Please make sure your data is on the first tab of the file."
      ];
    }
  } else if (upperCode.includes("PARSE") || upperCode.includes("ERROR")) {
    displayCode = "FILE ERROR";
    if (!autoDetails) {
      autoDetails = [
        "Failed to read the uploaded spreadsheet.",
        "Verify that the file is not corrupted or password-protected."
      ];
    }
  }

  const isLongCode = displayCode.length > 3;

  return (
    <StyledWrapper>
      <div className="card">
        <div className="orb orb--1" />
        <div className="orb orb--2" />
        <div className="orb orb--3" />
        <div className="orb orb--4" />
        <div className="error-container">
          <div className={`error-code ${isLongCode ? "error-code--text" : ""}`}>
            {displayCode}
          </div>
          <div className="error-msg">{message}</div>
          
          {autoDetails && autoDetails.length > 0 && (
            <div className="error-details">
              <div className="details-title">Required Format & Missing Elements:</div>
              <ul className="details-list">
                {autoDetails.map((detail, index) => (
                  <li key={index} className="detail-item">
                    <span className="bullet">•</span>
                    <span className="text">{detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="btn-container">
            {onButtonClick ? (
              <button onClick={onButtonClick} className="home-btn select-none pointer-events-auto cursor-pointer">
                {buttonText}
              </button>
            ) : (
              <a href={buttonHref} className="home-btn">
                {buttonText}
              </a>
            )}
          </div>
        </div>
        <div className="duck__wrapper">
          <div className="duck">
            <div className="duck__inner">
              <div className="duck__mouth" />
              <div className="duck__head">
                <div className="duck__eye" />
                <div className="duck__white" />
              </div>
              <div className="duck__body" />
              <div className="duck__wing" />
            </div>
            <div className="duck__foot duck__foot--1" />
            <div className="duck__foot duck__foot--2" />
            <div className="surface" />
          </div>
        </div>
      </div>
    </StyledWrapper>
  );
}

const StyledWrapper = styled.div`
  .card {
    --bg-color: #1e1e24;
    --bg-gradient: linear-gradient(135deg, #1e1e24 0%, #2a2a35 100%);
    --duck-body: #f4f4f5;
    --duck-wing: #e4e4e7;
    --duck-beak: #ff3b30;
    --duck-feet: #ff9f0a;
    --duck-eye: #18181b;

    --base-speed: 1s;
    --turbo-speed: 0.3s;

    position: relative;
    width: 100%;
    max-width: 600px;
    min-height: 520px;
    height: auto;
    padding: 2.5rem 1.5rem;
    background: var(--bg-gradient);
    border-radius: 24px;
    box-shadow:
      0 20px 50px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.3s ease;
  }

  .card:hover {
    transform: translateY(-5px);
  }

  .card:hover {
    --base-speed: var(--turbo-speed);
  }

  .card:hover .error-code {
    color: rgba(255, 255, 255, 0.1);
  }

  .card .error-container {
    text-align: center;
    z-index: 10;
    margin-bottom: 1.5rem;
    pointer-events: none;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .card .error-code {
    font-size: 10rem;
    font-weight: 800;
    color: rgba(255, 255, 255, 0.05);
    line-height: 0.8;
    transition: color 0.3s ease;
    letter-spacing: -5px;
  }

  .card .error-code.error-code--text {
    font-size: 3.5rem;
    font-weight: 900;
    letter-spacing: -1px;
    line-height: 1.1;
    margin-bottom: 1.25rem;
    margin-top: 0.5rem;
    color: rgba(255, 255, 255, 0.12);
    text-transform: uppercase;
  }

  .card .error-msg {
    font-size: 1.35rem;
    font-weight: 600;
    color: #fff;
    margin-top: -10px;
    margin-bottom: 1.5rem;
    letter-spacing: -0.5px;
    padding: 0 1rem;
    line-height: 1.3;
  }

  .card .error-details {
    margin: -0.5rem auto 1.5rem auto;
    padding: 1rem;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    width: 90%;
    max-width: 480px;
    text-align: left;
    font-size: 0.85rem;
    color: #e2e8f0;
    pointer-events: auto;
  }

  .card .details-title {
    font-weight: 700;
    margin-bottom: 0.5rem;
    color: var(--duck-feet);
    text-transform: uppercase;
    font-size: 0.75rem;
    letter-spacing: 0.5px;
  }

  .card .details-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .card .detail-item {
    display: flex;
    gap: 0.5rem;
    line-height: 1.4;
    align-items: flex-start;
  }

  .card .detail-item .bullet {
    color: var(--duck-beak);
    font-weight: bold;
    flex-shrink: 0;
  }

  .card .detail-item .text {
    color: #cbd5e1;
  }

  .card .btn-container {
    pointer-events: auto;
    z-index: 20;
  }

  .card .home-btn {
    pointer-events: auto;
    display: inline-block;
    padding: 12px 28px;
    background-color: #fff;
    color: #000;
    font-weight: 700;
    text-decoration: none;
    border-radius: 12px;
    font-size: 0.9rem;
    transition: all 0.2s ease;
    border: none;
  }

  .card .home-btn:hover {
    background-color: var(--duck-beak);
    color: white;
    transform: scale(1.05);
  }

  .card .duck__wrapper {
    display: grid;
    place-content: center;
    z-index: 5;
    transform: scale(0.85);

    transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .card:hover .duck__wrapper {
    transform: scale(0.85) rotate(5deg) translateX(20px);
  }

  .card .duck {
    display: flex;
    flex-direction: column;
    position: relative;
  }

  .card .duck__inner {
    display: flex;
    flex-direction: column;
    position: relative;

    animation: bird-up-down calc(var(--base-speed) / 2) linear infinite;
  }

  .card .duck__head {
    align-self: flex-end;
    width: 6rem;
    height: 4rem;
    border-radius: 8rem 8rem 0 0;
    background-color: var(--duck-body);
    position: relative;
    z-index: 1;
  }

  .card .duck__head::after,
  .card .duck__head::before {
    content: "";
    position: absolute;
    border-radius: 1rem;
    background-color: var(--duck-body);
    width: 0.4rem;
    height: 2rem;
    top: 0;
  }
  .card .duck__head::after {
    left: 44%;
    transform: translate(-50%, -50%) rotate(-30deg);
  }
  .card .duck__head::before {
    left: 45%;
    transform: translate(-50%, -50%) rotate(10deg);
  }

  .card .duck__white {
    position: absolute;
    top: 0.8rem;
    left: 0.8rem;
    width: 0.6rem;
    height: 1.3rem;
    transform: rotate(40deg);
    border-radius: 50%;
    border-left: 0.2rem solid rgba(255, 255, 255, 0.8);
  }

  .card .duck__eye {
    position: absolute;
    bottom: 0.2rem;
    right: 1rem;
    width: 0.8rem;
    height: 0.8rem;
    border-radius: 50%;
    background-color: var(--duck-eye);
    animation: eye-animation 2s infinite linear;
  }

  .card .duck__mouth {
    position: absolute;
    right: 0;
    top: 40%;
    width: 1rem;
    height: 1.2rem;
    transform: translate(90%, -50%);
    clip-path: polygon(0 0, 100% 40%, 100% 60%, 0% 100%);
    border-radius: 0 1rem 1rem 0;
    background-color: var(--duck-beak);
  }

  .card .duck__body {
    width: 9.5rem;
    height: 5rem;
    border-radius: 1rem 0 16rem 16rem;
    background-color: var(--duck-body);
    position: relative;
    overflow: hidden;
  }

  .card .duck__body::after {
    content: "";
    position: absolute;
    width: 105%;
    height: 200%;
    left: 50%;
    top: -95%;
    transform: translate(-50%, 0.02rem) rotate(-6deg);
    border-radius: 50%;
    border-bottom: 1rem solid #e4e4e7;
  }

  .card .duck__wing {
    position: absolute;
    left: 0.6rem;
    top: 55%;
    width: 4rem;
    height: 2.4rem;
    border-radius: 1rem 1rem 4rem 4rem;
    background-color: var(--duck-wing);
    transform: translate(0, -50%);
    transform-origin: right;
    animation: wing-animation var(--base-speed) linear infinite;
    z-index: 1;
  }

  .card .duck__foot {
    position: absolute;
    width: 0.6rem;
    height: 2rem;
    background-color: var(--duck-feet);
    z-index: -1;
  }

  .card .duck__foot::after {
    content: "";
    position: absolute;
    width: 2rem;
    height: 0.6rem;
    bottom: 0rem;
    left: -0.5rem;
    background-color: var(--duck-feet);
    border-radius: 1rem;
  }

  .card .duck__foot--1,
  .card .duck__foot--2 {
    left: 40%;
    bottom: 0;
    transform: translate(-50%, 80%);
  }

  .card .duck__foot--1 {
    animation: foot-ans var(--base-speed) linear infinite;
  }
  .card .duck__foot--2 {
    animation: foot-ans var(--base-speed) calc(var(--base-speed) / 2) linear
      infinite;
  }

  .card .surface {
    position: absolute;
    bottom: -1.9rem;
    left: 55%;
    transform: translateX(-50%);
    background-color: rgba(0, 0, 0, 0.2);
    width: 8rem;
    height: 0.5rem;
    border-radius: 1rem;
    animation: surface-animation calc(var(--base-speed) / 2) linear infinite;
    filter: blur(2px);
  }

  .card .orb {
    position: absolute;
    border-radius: 50%;
    background-color: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(5px);
    animation: orb-animation 8s linear infinite;
  }

  .card:hover .orb {
    width: 150px !important;
    height: 2px !important;
    border-radius: 2px;
    background-color: rgba(255, 255, 255, 0.2);
    animation-duration: 0.5s;
  }

  .card .orb--1 {
    top: 10%;
    width: 40px;
    height: 40px;
    animation-delay: 0s;
  }
  .card .orb--2 {
    top: 30%;
    width: 20px;
    height: 20px;
    animation-delay: -2s;
  }
  .card .orb--3 {
    top: 60%;
    width: 60px;
    height: 60px;
    animation-delay: -4s;
  }
  .card .orb--4 {
    top: 80%;
    width: 30px;
    height: 30px;
    animation-delay: -6s;
  }

  @keyframes surface-animation {
    0%,
    100% {
      transform: translateX(-50%) scaleX(0.9);
    }
    50% {
      transform: translateX(-50%) scaleX(1);
    }
  }

  @keyframes foot-ans {
    0% {
      transform: translate(-50%, 80%) rotate(0deg);
    }
    10% {
      transform: translate(-150%, 80%) rotate(10deg);
    }
    20% {
      transform: translate(-150%, 10%) rotate(10deg);
    }
    40% {
      transform: translate(400%, 10%) rotate(-20deg);
    }
    60% {
      transform: translate(600%, 60%) rotate(-20deg);
    }
    70% {
      transform: translate(500%, 60%) rotate(0deg);
    }
  }

  @keyframes bird-up-down {
    0%,
    100% {
      transform: translateY(0.4rem);
    }
    50% {
      transform: translateY(0rem);
    }
  }

  @keyframes wing-animation {
    0%,
    100% {
      transform: translate(0, -50%) rotate(16deg);
    }
    50% {
      transform: translate(0, -50%) rotate(-2deg);
    }
  }

  @keyframes eye-animation {
    0%,
    20% {
      transform: scaleY(1);
    }
    10% {
      transform: scaleY(0);
    }
  }

  @keyframes orb-animation {
    0% {
      transform: translateX(650px);
      opacity: 0;
    }
    10% {
      opacity: 1;
    }
    90% {
      opacity: 1;
    }
    100% {
      transform: translateX(-200px);
      opacity: 0;
    }
  }
`;

export default ErrorCard;
