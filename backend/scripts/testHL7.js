const hl7Parser = require('../utils/hl7Parser');

const sampleHL7 = `
<ClinicalDocument xmlns="urn:hl7-org:v3">
  <recordTarget>
    <patientRole>
      <id extension="LAB-9988" root="2.16.840.1.113883.19.5"/>
      <patient>
        <name>
          <given>Juan</given>
          <family>Pérez</family>
        </name>
      </patient>
    </patientRole>
  </recordTarget>
  <component>
    <structuredBody>
      <section>
        <title>Resultados de Laboratorio</title>
        <entry>
          <observation>
            <code code="2339-0" displayName="Glucosa en sangre"/>
            <value value="105" unit="mg/dL"/>
          </observation>
        </entry>
        <entry>
          <observation>
            <code code="2085-9" displayName="Colesterol HDL"/>
            <value value="45" unit="mg/dL"/>
          </observation>
        </entry>
      </section>
    </structuredBody>
  </component>
</ClinicalDocument>
`;

async function runTest() {
    console.log('🧪 Iniciando prueba de HL7 Parser...');
    try {
        const data = await hl7Parser.parse(sampleHL7);
        console.log('✅ Datos extraídos exitosamente:');
        console.log(JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('❌ Error en la prueba:', error.message);
    }
}

runTest();
