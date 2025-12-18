// DOM Elements
        const jobDescriptionInput = document.getElementById('jobDescription');
        const resumeUploadInput = document.getElementById('resumeUpload');
        const analyzeButton = document.getElementById('analyzeButton');
        const loadingSpinner = document.getElementById('loadingSpinner');
        const buttonText = document.getElementById('buttonText');
        const fileErrorDisplay = document.getElementById('fileError');
        const resumeLoadedMessage = document.getElementById('resumeLoadedMessage');
        const errorMessageDisplay = document.getElementById('errorMessage');
        const errorTextDisplay = document.getElementById('errorText');
        const analysisResultContainer = document.getElementById('analysisResultContainer');

        // Analysis result sections
        const resumeScoreSection = document.getElementById('resumeScoreSection');
        const resumeScoreValue = document.getElementById('resumeScoreValue');
        const resumeScoreText = document.getElementById('resumeScoreText');
        const keySkillsSection = document.getElementById('keySkillsSection');
        const keySkillsContent = document.getElementById('keySkillsContent');
        const presenceInResumeSection = document.getElementById('presenceInResumeSection');
        const presenceInResumeContent = document.getElementById('presenceInResumeContent');
        const missingWeakAreasSection = document.getElementById('missingWeakAreasSection');
        const missingWeakAreasContent = document.getElementById('missingWeakAreasContent');
        const suggestionsSection = document.getElementById('suggestionsSection');
        const suggestionsContent = document.getElementById('suggestionsContent');
        const grammarReviewSection = document.getElementById('grammarReviewSection');
        const grammarReviewContent = document.getElementById('grammarReviewContent');
        const relatedJobsSection = document.getElementById('relatedJobsSection');
        const relatedJobsContent = document.getElementById('relatedJobsContent');

        let resumeContent = ''; // Stores the extracted resume text
        let pdfjsLoaded = false; // Flag to track pdf.js loading status

        // --- Utility Functions ---

        /**
         * Shows a loading spinner and disables the analyze button.
         */
        function showLoading() {
            loadingSpinner.classList.remove('hidden');
            buttonText.textContent = 'Analyzing...';
            analyzeButton.disabled = true;
            errorMessageDisplay.classList.add('hidden');
            analysisResultContainer.classList.add('hidden');
        }

        /**
         * Hides the loading spinner and enables the analyze button.
         */
        function hideLoading() {
            loadingSpinner.classList.add('hidden');
            buttonText.textContent = 'Analyze Resume';
            analyzeButton.disabled = false;
        }

        /**
         * Displays an error message.
         * @param {string} message - The error message to display.
         */
        function displayError(message) {
            errorMessageDisplay.classList.remove('hidden');
            errorTextDisplay.textContent = message;
        }

        /**
         * Clears all error messages.
         */
        function clearErrors() {
            errorMessageDisplay.classList.add('hidden');
            fileErrorDisplay.classList.add('hidden');
        }

        /**
         * Clears all analysis results from the display.
         */
        function clearAnalysisResults() {
            analysisResultContainer.classList.add('hidden');
            resumeScoreSection.classList.add('hidden');
            keySkillsSection.classList.add('hidden');
            presenceInResumeSection.classList.add('hidden');
            missingWeakAreasSection.classList.add('hidden');
            suggestionsSection.classList.add('hidden');
            grammarReviewSection.classList.add('hidden');
            relatedJobsSection.classList.add('hidden');
        }

        /**
         * Parses the raw text response from the LLM into a structured object.
         * This function looks for specific headings in the LLM's markdown output.
         * @param {string} rawText - The raw text response from the LLM.
         * @returns {object} - An object containing parsed sections of the analysis.
         */
        function parseLLMResponse(rawText) {
            const result = {};
            // Split the text by common markdown headings to extract sections
            // This regex looks for '## ' or '### ' followed by any characters until a colon, then optional whitespace
            const sections = rawText.split(/(##\s.*?:\s*|###\s.*?:\s*)/g);

            let currentSectionKey = '';
            for (let i = 0; i < sections.length; i++) {
                let section = sections[i].trim();

                // Check for and clean up potential empty strings from split
                if (!section) continue;

                // Identify the heading and set the current section key
                if (section.startsWith('## Key Skills/Keywords from Job Description:')) {
                    currentSectionKey = 'keySkills';
                } else if (section.startsWith('## Presence in Resume:')) {
                    currentSectionKey = 'presenceInResume';
                } else if (section.startsWith('## Missing/Weak Areas:')) {
                    currentSectionKey = 'missingWeakAreas';
                } else if (section.startsWith('## Actionable Suggestions for Improvement:')) {
                    currentSectionKey = 'suggestions';
                } else if (section.startsWith('## Grammar and Punctuation Review:')) {
                    currentSectionKey = 'grammarReview';
                } else if (section.startsWith('## Resume Score (out of 100):')) {
                    currentSectionKey = 'resumeScore';
                } else if (section.startsWith('## Related Job Search Keywords (for LinkedIn):')) {
                    currentSectionKey = 'relatedJobs';
                } else {
                    // Append content to the current section
                    if (currentSectionKey) {
                        if (result[currentSectionKey]) {
                            result[currentSectionKey] += section;
                        } else {
                            result[currentSectionKey] = section;
                        }
                    }
                }
            }

            // Clean up and extract score specifically
            if (result.resumeScore) {
                const scoreMatch = result.resumeScore.match(/(\d+)\s*\/?\s*100/);
                result.score = scoreMatch ? parseInt(scoreMatch[1], 10) : 'N/A';
                result.resumeScore = result.resumeScore.replace(/(\d+)\s*\/?\s*100/, '').trim(); // Remove score from text
            }

            return result;
        }


        /**
         * Displays the parsed analysis results in the UI.
         * @param {object} parsedResult - The structured analysis result.
         */
        function displayAnalysisResults(parsedResult) {
            clearAnalysisResults(); // Clear previous results
            analysisResultContainer.classList.remove('hidden');

            if (parsedResult.score) {
                resumeScoreSection.classList.remove('hidden');
                resumeScoreValue.textContent = `${parsedResult.score}/100`;
                resumeScoreText.innerHTML = parsedResult.resumeScore.replace(/\n/g, '<br />');
            }
            if (parsedResult.keySkills) {
                keySkillsSection.classList.remove('hidden');
                keySkillsContent.innerHTML = parsedResult.keySkills.replace(/\n/g, '<br />');
            }
            if (parsedResult.presenceInResume) {
                presenceInResumeSection.classList.remove('hidden');
                presenceInResumeContent.innerHTML = parsedResult.presenceInResume.replace(/\n/g, '<br />');
            }
            if (parsedResult.missingWeakAreas) {
                missingWeakAreasSection.classList.remove('hidden');
                missingWeakAreasContent.innerHTML = parsedResult.missingWeakAreas.replace(/\n/g, '<br />');
            }
            if (parsedResult.suggestions) {
                suggestionsSection.classList.remove('hidden');
                suggestionsContent.innerHTML = parsedResult.suggestions.replace(/\n/g, '<br />');
            }
            if (parsedResult.grammarReview) {
                grammarReviewSection.classList.remove('hidden');
                grammarReviewContent.innerHTML = parsedResult.grammarReview.replace(/\n/g, '<br />');
            }
            if (parsedResult.relatedJobs) {
                relatedJobsSection.classList.remove('hidden');
                relatedJobsContent.innerHTML = parsedResult.relatedJobs.replace(/\n/g, '<br />');
            }
        }

        // --- PDF.js Integration ---

        // Load pdf.js library dynamically and set worker source
        window.onload = function() {
            if (window.pdfjsLib) {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
                pdfjsLoaded = true;
            } else {
                displayError('Failed to load PDF processing library. Please check your internet connection.');
            }
        };

        /**
         * Extracts text from a PDF file using pdf.js.
         * @param {File} file - The PDF file object.
         * @returns {Promise<string>} - A promise that resolves with the extracted text.
         */
        async function extractTextFromPdf(file) {
            if (!pdfjsLoaded) {
                throw new Error('PDF processing library not loaded yet. Please wait a moment and try again.');
            }

            const reader = new FileReader();
            return new Promise((resolve, reject) => {
                reader.onload = async (e) => {
                    try {
                        const pdfData = new Uint8Array(e.target.result);
                        const pdf = await window.pdfjsLib.getDocument({ data: pdfData }).promise;
                        let fullText = '';
                        for (let i = 1; i <= pdf.numPages; i++) {
                            const page = await pdf.getPage(i);
                            const textContent = await page.getTextContent();
                            fullText += textContent.items.map(item => item.str).join(' ') + '\n';
                        }
                        resolve(fullText);
                    } catch (err) {
                        reject(new Error(`Failed to parse PDF. It might be corrupted or password-protected. ${err.message}`));
                    }
                };
                reader.onerror = () => reject(new Error('Failed to read PDF file.'));
                reader.readAsArrayBuffer(file);
            });
        }

        // --- Event Handlers ---

        /**
         * Handles the file upload event. Reads the content of the uploaded file.
         * Supports TXT directly and attempts to parse PDF.
         * Displays an error if DOCX is uploaded or if PDF parsing fails.
         * @param {Event} event - The file input change event.
         */
        async function handleFileChange(event) {
            const file = event.target.files[0];
            if (file) {
                fileErrorDisplay.classList.add('hidden');
                resumeLoadedMessage.classList.add('hidden');
                resumeContent = ''; // Clear previous content

                if (file.type === 'text/plain') {
                    return new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                            resumeContent = e.target.result;
                            resumeLoadedMessage.classList.remove('hidden');
                            resolve();
                        };
                        reader.onerror = () => {
                            fileErrorDisplay.textContent = 'Failed to read TXT file. Please try again.';
                            fileErrorDisplay.classList.remove('hidden');
                            reject('Failed to read TXT file.');
                        };
                        reader.readAsText(file);
                    });
                } else if (file.type === 'application/pdf') {
                    try {
                        const text = await extractTextFromPdf(file);
                        resumeContent = text;
                        resumeLoadedMessage.classList.remove('hidden');
                        fileErrorDisplay.classList.add('hidden'); // Clear any previous file errors
                    } catch (err) {
                        fileErrorDisplay.textContent = `Error processing PDF: ${err.message}`;
                        fileErrorDisplay.classList.remove('hidden');
                        resumeContent = '';
                    }
                } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.type === 'application/msword') {
                    fileErrorDisplay.textContent =
                        'For DOCX/DOC files, please convert your resume to plain text (.txt) before uploading for accurate analysis. ' +
                        'Direct parsing of these formats client-side is not fully supported in this prototype.';
                    fileErrorDisplay.classList.remove('hidden');
                    resumeContent = '';
                } else {
                    fileErrorDisplay.textContent = 'Unsupported file type. Please upload a plain text (.txt), PDF, or DOCX/DOC file.';
                    fileErrorDisplay.classList.remove('hidden');
                    resumeContent = '';
                }
            } else {
                resumeContent = '';
                fileErrorDisplay.classList.add('hidden');
                resumeLoadedMessage.classList.add('hidden');
            }
        }

        /**
         * Handles the analysis process when the "Analyze Resume" button is clicked.
         * It sends the job description and resume content to the Gemini API for analysis.
         */
        async function handleAnalyze() {
            clearErrors();
            clearAnalysisResults();
            showLoading();

            const jobDesc = jobDescriptionInput.value.trim();

            if (!jobDesc || !resumeContent) {
                displayError('Please enter the Job Description and upload your Resume content.');
                hideLoading();
                return;
            }
            if (fileErrorDisplay.classList.contains('hidden') === false) { // Check if a file error is currently displayed
                displayError('Please resolve the file upload issue before analyzing.');
                hideLoading();
                return;
            }

            const prompt = `
                You are a "Smart Resume Radar" AI. Your task is to analyze a given resume against a job description.
                Provide a detailed comparison, highlighting:
                
                ## Key Skills/Keywords from Job Description:
                List the most important skills and keywords from the job description.

                ## Presence in Resume:
                For each key skill/keyword identified, state whether it is clearly present in the resume.

                ## Missing/Weak Areas:
                Identify skills or experiences from the job description that are either missing from the resume or could be strengthened.

                ## Actionable Suggestions for Improvement:
                Provide specific, actionable advice on how the user can modify their resume to better align with the job description. Focus on adding relevant keywords, rephrasing experiences, or highlighting specific achievements.

                ## Grammar and Punctuation Review:
                Point out any significant grammar or punctuation errors and suggest corrections. If no major errors, state "No significant grammar or punctuation errors found."

                ## Resume Score (out of 100):
                Provide a numerical score (e.g., "75/100") reflecting how well the resume matches the job description and its overall quality (grammar, clarity, completeness).

                ## Related Job Search Keywords (for LinkedIn):
                Suggest relevant keywords or job titles based on the job description and resume that the user can use to search for similar roles on platforms like LinkedIn. (Note: Direct integration with LinkedIn is not possible, these are suggestions for manual search.)

                ---
                Job Description:
                ${jobDesc}

                ---
                Resume Content:
                ${resumeContent}
                ---`;

            try {
                const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
                const payload = { contents: chatHistory };

                const apiKey = "AIzaSyAy0NNRJo0v7KCOozphAZb6w_4gYrFm9R8"; // Canvas will inject this at runtime. **REPLACE THIS WITH YOUR ACTUAL GEMINI API KEY FOR TESTING.**
                const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(`API error: ${response.status} - ${errorData.error.message || 'Unknown error'}`);
                }

                const result = await response.json();

                if (result.candidates && result.candidates.length > 0 &&
                    result.candidates[0].content && result.candidates[0].content.parts &&
                    result.candidates[0].content.parts.length > 0) {
                    const text = result.candidates[0].content.parts[0].text;
                    const parsedResult = parseLLMResponse(text);
                    displayAnalysisResults(parsedResult);
                } else {
                    displayError('No valid analysis could be generated. Please try again.');
                }
            } catch (err) {
                console.error('Error during analysis:', err);
                displayError(`Failed to analyze resume: ${err.message}`);
            } finally {
                hideLoading();
            }
        }

        // --- Event Listeners ---
        resumeUploadInput.addEventListener('change', handleFileChange);
        analyzeButton.addEventListener('click', handleAnalyze);